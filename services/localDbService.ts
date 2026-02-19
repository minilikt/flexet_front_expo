import * as SQLite from 'expo-sqlite';

export const DATABASE_NAME = 'flex.db';

export async function migrateDbIfNeeded(db: SQLite.SQLiteDatabase) {
  const DATABASE_VERSION = 7;
  let { user_version: currentDbVersion } = (await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  )) || { user_version: 0 };

  console.log(`[localDb] Current DB version: ${currentDbVersion}`);

  if (currentDbVersion >= DATABASE_VERSION) {
    await db.execAsync('PRAGMA journal_mode = WAL');
    return;
  }

  await db.execAsync('PRAGMA journal_mode = WAL');

  if (currentDbVersion === 0) {
    console.log('[localDb] Initializing database tables...');

    // Create users table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        profile_json TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create workout_plans table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS workout_plans (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        status TEXT,
        plan_json TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create active_session table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS active_session (
        id TEXT PRIMARY KEY NOT NULL,
        plan_id TEXT NOT NULL,
        session_json TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create analytics_cache table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS analytics_cache (
        key TEXT PRIMARY KEY NOT NULL,
        value_json TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create daily_activities table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS daily_activities (
        date TEXT PRIMARY KEY NOT NULL,
        active_minutes INTEGER DEFAULT 0,
        workouts_count INTEGER DEFAULT 0,
        success_score REAL DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    currentDbVersion = 1;
  }

  if (currentDbVersion === 1) {
    console.log('[localDb] Migrating to version 2 (exercises table)...');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        category TEXT,
        muscles TEXT,
        equipment TEXT,
        gif_url TEXT,
        instructions TEXT,
        exercise_json TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    currentDbVersion = 2;
  }

  if (currentDbVersion === 2) {
    console.log('[localDb] Migrating to version 3 (paused_workout table)...');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS paused_workout (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL,
        session_data TEXT NOT NULL,
        workout_state TEXT NOT NULL,
        paused_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    currentDbVersion = 3;
  }

  if (currentDbVersion === 3) {
    console.log('[localDb] Migrating to version 4 (active_workout_session table)...');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS active_workout_session (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL,
        session_data TEXT NOT NULL,
        workout_state TEXT NOT NULL,
        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    currentDbVersion = 4;
  }

  if (currentDbVersion === 4) {
    console.log('[localDb] Migrating to version 5 (sync_queue table)...');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY NOT NULL,
        payload TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
    currentDbVersion = 5;
  }

  if (currentDbVersion === 5) {
    console.log('[localDb] Migrating to version 6 (daily_activities table)...');
    try {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS daily_activities (
          date TEXT PRIMARY KEY NOT NULL,
          active_minutes INTEGER DEFAULT 0,
          workouts_count INTEGER DEFAULT 0,
          success_score REAL DEFAULT 0,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
    } catch (e) {
      console.log('[localDb] Migration to v6: table already exists or error', e);
    }
    currentDbVersion = 6;
  }

  if (currentDbVersion === 6) {
    console.log(
      '[localDb] Migrating to version 7 (raw_session_data for active_workout_session)...'
    );
    try {
      await db.execAsync(`
        ALTER TABLE active_workout_session ADD COLUMN raw_session_data TEXT;
      `);
    } catch (e) {
      console.log('[localDb] Migration to v7: COLUMN already exists or error', e);
    }
    currentDbVersion = 7;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  console.log('[localDb] Database migrations completed.');
}

// Write queue to serialize DB writes and avoid "Error finalizing statement" race conditions
let writeQueue = Promise.resolve();

const serializedWrite = async <T>(operation: () => Promise<T>): Promise<T> => {
  const result = writeQueue.then(operation);
  writeQueue = result.then(
    () => {},
    () => {}
  ); // Keep queue moving even on error
  return result;
};

export const localDbService = {
  // User Profile
  async saveUserProfile(db: SQLite.SQLiteDatabase, user: any) {
    await db.runAsync(
      'INSERT OR REPLACE INTO users (id, email, name, profile_json, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
      [user.id, user.email, user.name || '', JSON.stringify(user)]
    );
  },

  async getUserProfile(db: SQLite.SQLiteDatabase) {
    const row = await db.getFirstAsync<{ profile_json: string }>(
      'SELECT profile_json FROM users LIMIT 1'
    );
    return row ? JSON.parse(row.profile_json) : null;
  },

  // Workout Plans
  async saveWorkoutPlans(db: SQLite.SQLiteDatabase, plans: any[]) {
    console.log(`[localDb] Saving ${plans.length} plans to SQLite...`);
    for (const plan of plans) {
      try {
        const name = plan.name || `Plan ${plan.id.substring(0, 4)}`;
        const status = plan.status || 'ACTIVE'; // Fallback to ACTIVE for now

        await db.runAsync(
          'INSERT OR REPLACE INTO workout_plans (id, user_id, name, status, plan_json, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
          [plan.id, plan.userId || '', name, status, JSON.stringify(plan)]
        );
        console.log(`[localDb] Saved plan: ${name} (${plan.id})`);
      } catch (err) {
        console.error(`[localDb] Failed to save plan ${plan.id}:`, err);
      }
    }
  },

  async getWorkoutPlans(db: SQLite.SQLiteDatabase) {
    const rows = await db.getAllAsync<{ plan_json: string }>('SELECT plan_json FROM workout_plans');
    return rows.map((row) => JSON.parse(row.plan_json));
  },

  async getActiveWorkoutPlan(db: SQLite.SQLiteDatabase) {
    const row = await db.getFirstAsync<{ plan_json: string }>(
      "SELECT plan_json FROM workout_plans WHERE status = 'ACTIVE' LIMIT 1"
    );
    return row ? JSON.parse(row.plan_json) : null;
  },

  // Active Session
  async saveActiveSession(db: SQLite.SQLiteDatabase, session: any) {
    // Always clear the existing session first to ensure only one "current" session is cached
    await db.runAsync('DELETE FROM active_session');

    if (!session) {
      return;
    }
    await db.runAsync(
      'INSERT OR REPLACE INTO active_session (id, plan_id, session_json, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
      [session.id, session.planId, JSON.stringify(session)]
    );
  },

  async getActiveSession(db: SQLite.SQLiteDatabase) {
    const row = await db.getFirstAsync<{ session_json: string }>(
      'SELECT session_json FROM active_session LIMIT 1'
    );
    return row ? JSON.parse(row.session_json) : null;
  },

  // Analytics
  async saveAnalytics(db: SQLite.SQLiteDatabase, key: string, data: any) {
    await db.runAsync(
      'INSERT OR REPLACE INTO analytics_cache (key, value_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
      [key, JSON.stringify(data)]
    );
  },

  async getAnalytics(db: SQLite.SQLiteDatabase, key: string) {
    const row = await db.getFirstAsync<{ value_json: string }>(
      'SELECT value_json FROM analytics_cache WHERE key = ?',
      [key]
    );
    return row ? JSON.parse(row.value_json) : null;
  },

  async clearDatabase(db: SQLite.SQLiteDatabase) {
    return serializedWrite(async () => {
      await db.execAsync(`
              DELETE FROM users;
              DELETE FROM workout_plans;
              DELETE FROM active_session;
              DELETE FROM analytics_cache;
              DELETE FROM exercises;
              DELETE FROM paused_workout;
              DELETE FROM active_workout_session;
              DELETE FROM daily_activities;
          `);
    });
  },

  // Global Exercise Cache
  async saveExercises(db: SQLite.SQLiteDatabase, exercises: any[]) {
    for (const ex of exercises) {
      await db.runAsync(
        'INSERT OR REPLACE INTO exercises (id, name, category, muscles, equipment, gif_url, instructions, exercise_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
        [
          ex.id,
          ex.name,
          ex.category?.name || '',
          JSON.stringify(ex.muscles || []),
          JSON.stringify(ex.equipment || []),
          ex.gifUrl || '',
          JSON.stringify(ex.instructions || []),
          JSON.stringify(ex),
        ]
      );
    }
  },

  async searchExercisesLocally(db: SQLite.SQLiteDatabase, query: string) {
    const rows = await db.getAllAsync<{ exercise_json: string }>(
      'SELECT exercise_json FROM exercises WHERE name LIKE ? LIMIT 50',
      [`%${query}%`]
    );
    return rows.map((row) => JSON.parse(row.exercise_json));
  },

  // Paused Workout
  async savePausedWorkout(db: SQLite.SQLiteDatabase, workout: any) {
    return serializedWrite(async () => {
      try {
        // Default expiry 24 hours
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        await db.runAsync(
          'INSERT OR REPLACE INTO paused_workout (id, session_id, session_data, workout_state, paused_at, expires_at, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP)',
          [
            workout.id,
            workout.sessionId,
            JSON.stringify(workout.session),
            JSON.stringify(workout.workoutState),
            expiresAt,
          ]
        );
      } catch (error) {
        console.error('[localDb] Failed to save paused workout:', error);
        throw error;
      }
    });
  },

  async getPausedWorkout(db: SQLite.SQLiteDatabase) {
    const row = await db.getFirstAsync<{
      id: string;
      session_id: string;
      session_data: string;
      workout_state: string;
      paused_at: string;
      expires_at: string;
    }>('SELECT * FROM paused_workout LIMIT 1');

    if (!row) return null;

    return {
      id: row.id,
      sessionId: row.session_id,
      session: JSON.parse(row.session_data),
      workoutState: JSON.parse(row.workout_state),
      pausedAt: row.paused_at,
      expiresAt: row.expires_at,
    };
  },

  async clearPausedWorkout(db: SQLite.SQLiteDatabase) {
    await db.runAsync('DELETE FROM paused_workout');
  },

  async clearExpiredPausedWorkouts(db: SQLite.SQLiteDatabase) {
    await db.runAsync('DELETE FROM paused_workout WHERE expires_at < datetime("now")');
  },

  // Active Workout Session (Local-First)
  async saveActiveWorkoutSession(db: SQLite.SQLiteDatabase, workoutSession: any) {
    return serializedWrite(async () => {
      try {
        await db.runAsync(
          'INSERT OR REPLACE INTO active_workout_session (id, session_id, session_data, raw_session_data, workout_state, started_at, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
          [
            workoutSession.id,
            workoutSession.sessionId,
            JSON.stringify(workoutSession.session),
            workoutSession.rawSession ? JSON.stringify(workoutSession.rawSession) : null,
            JSON.stringify(workoutSession.workoutState),
          ]
        );
      } catch (error) {
        console.error('[localDb] Failed to save active workout session:', error);
        throw error;
      }
    });
  },

  async getActiveWorkoutSession(db: SQLite.SQLiteDatabase) {
    const row = await db.getFirstAsync<{
      id: string;
      session_id: string;
      session_data: string;
      raw_session_data: string | null;
      workout_state: string;
      started_at: string;
      updated_at: string;
    }>('SELECT * FROM active_workout_session LIMIT 1');

    if (!row) return null;

    return {
      id: row.id,
      sessionId: row.session_id,
      session: JSON.parse(row.session_data),
      rawSession: row.raw_session_data ? JSON.parse(row.raw_session_data) : null,
      workoutState: JSON.parse(row.workout_state),
      startedAt: row.started_at,
      updatedAt: row.updated_at,
    };
  },

  async clearActiveWorkoutSession(db: SQLite.SQLiteDatabase) {
    await db.runAsync('DELETE FROM active_workout_session');
  },

  // Sync Queue
  async addToSyncQueue(db: SQLite.SQLiteDatabase, payload: any) {
    return serializedWrite(async () => {
      const id = Math.random().toString(36).substring(7); // Simple random ID
      await db.runAsync(
        'INSERT INTO sync_queue (id, payload, created_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
        [id, JSON.stringify(payload)]
      );
      return id;
    });
  },

  async getSyncQueue(db: SQLite.SQLiteDatabase) {
    const rows = await db.getAllAsync<{ id: string; payload: string; created_at: string }>(
      'SELECT * FROM sync_queue ORDER BY created_at ASC'
    );
    return rows.map((row) => ({
      id: row.id,
      payload: JSON.parse(row.payload),
      createdAt: row.created_at,
    }));
  },

  async removeFromSyncQueue(db: SQLite.SQLiteDatabase, id: string) {
    await db.runAsync('DELETE FROM sync_queue WHERE id = ?', [id]);
  },

  // Daily Activities
  async saveDailyActivity(db: SQLite.SQLiteDatabase, activity: any) {
    return serializedWrite(async () => {
      await db.runAsync(
        `INSERT OR REPLACE INTO daily_activities (date, active_minutes, workouts_count, success_score, updated_at) 
               VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [activity.date, activity.activeMinutes, activity.workoutsCount, activity.successScore]
      );
    });
  },

  async getDailyActivity(db: SQLite.SQLiteDatabase, date: string) {
    return await db.getFirstAsync<any>('SELECT * FROM daily_activities WHERE date = ?', [date]);
  },

  async getAllDailyActivities(db: SQLite.SQLiteDatabase) {
    return await db.getAllAsync<any>('SELECT * FROM daily_activities ORDER BY date DESC');
  },

  async getNextWorkoutSession(db: SQLite.SQLiteDatabase) {
    const activePlan = await this.getActiveWorkoutPlan(db);
    if (!activePlan) {
      console.log('[localDb] No active plan found in SQLite');
      return null;
    }

    // Backend uses CamelCase: planJson
    const planData = activePlan.planJson || activePlan;

    if (!planData || !planData.weeks) {
      console.warn('[localDb] Active plan has no weeks data:', activePlan.id);
      return null;
    }

    // 1. Determine current day index (0-based)
    const startDate = new Date(activePlan.startDate || planData.startDate || Date.now());
    const diffTime = Math.abs(Date.now() - startDate.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    const weekIndex = Math.floor(diffDays / 7);
    const dayInWeek = diffDays % 7; // 0-6

    console.log(`[localDb] Current Plan Progress: Week ${weekIndex + 1}, Day ${dayInWeek + 1}`);

    // 2. Find the session for this week and day
    const week =
      (planData.weeks || []).find((w: any) => w.week === weekIndex + 1) ||
      (planData.weeks || [])[0];

    if (!week) return null;

    const session =
      (week.sessions || []).find((s: any) => s.day === dayInWeek + 1) ||
      (week.sessions || []).find((s: any) => !s.rest); // Fallback to first non-rest if day out of bounds

    if (!session || session.rest) return null;

    // 3. Hydrate with Exercise Library metadata
    const library = planData.exerciseLibrary || {};

    return {
      ...session,
      planId: activePlan.id,
      exerciseLibrary: library,
    };
  },
};
