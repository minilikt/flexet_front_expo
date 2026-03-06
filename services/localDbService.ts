import * as SQLite from 'expo-sqlite';

export const DATABASE_NAME = 'flex.db';

export async function migrateDbIfNeeded(db: SQLite.SQLiteDatabase) {
  const DATABASE_VERSION = 12;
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
        is_dirty INTEGER DEFAULT 0,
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
        type TEXT DEFAULT 'SESSION_COMPLETE',
        retry_count INTEGER DEFAULT 0,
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

  if (currentDbVersion === 7) {
    console.log('[localDb] Migrating to version 8 (hourly_distribution for daily_activities)...');
    try {
      await db.execAsync(`
        ALTER TABLE daily_activities ADD COLUMN hourly_distribution TEXT;
      `);
    } catch (e) {
      console.log('[localDb] Migration to v8: COLUMN already exists or error', e);
    }
    currentDbVersion = 8;
  }

  if (currentDbVersion === 8) {
    console.log('[localDb] Migrating to version 9 (calories_burned for daily_activities)...');
    try {
      await db.execAsync(`
        ALTER TABLE daily_activities ADD COLUMN calories_burned INTEGER DEFAULT 0;
      `);
    } catch (e) {
      console.log('[localDb] Migration to v9: COLUMN already exists or error', e);
    }
    currentDbVersion = 9;
  }

  if (currentDbVersion === 9) {
    console.log('[localDb] Migrating to version 10 (exercises_count for daily_activities)...');
    try {
      await db.execAsync(`
        ALTER TABLE daily_activities ADD COLUMN exercises_count INTEGER DEFAULT 0;
      `);
    } catch (e) {
      console.log('[localDb] Migration to v10: COLUMN already exists or error', e);
    }
    currentDbVersion = 10;
  }

  if (currentDbVersion === 10) {
    console.log('[localDb] Migrating to version 11 (sync_queue enhancements and user dirty tracking)...');
    // Version 11 adds the essential columns for offline sync
    try {
      try { await db.execAsync('ALTER TABLE users ADD COLUMN is_dirty INTEGER DEFAULT 0;'); } catch (e) { }
      try { await db.execAsync("ALTER TABLE sync_queue ADD COLUMN type TEXT DEFAULT 'SESSION_COMPLETE';"); } catch (e) { }
      try { await db.execAsync('ALTER TABLE sync_queue ADD COLUMN retry_count INTEGER DEFAULT 0;'); } catch (e) { }
    } catch (e) {
      console.log('[localDb] Migration to v11 error:', e);
    }
    currentDbVersion = 11;
  }

  if (currentDbVersion === 11) {
    console.log('[localDb] Migrating to version 12 (column safety fix)...');
    // Ensure columns exist even if previous v11 migration failed silently
    try {
      try { await db.execAsync('SELECT is_dirty FROM users LIMIT 1'); } catch (e) {
        console.log('[localDb] v12 Fix: adding missing is_dirty to users');
        await db.execAsync('ALTER TABLE users ADD COLUMN is_dirty INTEGER DEFAULT 0;');
      }

      try { await db.execAsync('SELECT type, retry_count FROM sync_queue LIMIT 1'); } catch (e) {
        console.log('[localDb] v12 Fix: adding missing columns to sync_queue');
        try { await db.execAsync("ALTER TABLE sync_queue ADD COLUMN type TEXT DEFAULT 'SESSION_COMPLETE';"); } catch (e) { }
        try { await db.execAsync('ALTER TABLE sync_queue ADD COLUMN retry_count INTEGER DEFAULT 0;'); } catch (e) { }
      }
    } catch (e) {
      console.log('[localDb] Migration to v12 error:', e);
    }
    currentDbVersion = 12;
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  console.log('[localDb] Database migrations completed.');
}

// Write queue to serialize DB writes and avoid "Error finalizing statement" race conditions
let writeQueue = Promise.resolve();

const serializedWrite = async <T>(operation: () => Promise<T>): Promise<T> => {
  const result = writeQueue.then(operation);
  writeQueue = result.then(
    () => { },
    () => { }
  ); // Keep queue moving even on error
  return result;
};

export const localDbService = {
  // User Profile
  async saveUserProfile(db: SQLite.SQLiteDatabase, user: any, isDirty = 0) {
    return serializedWrite(async () => {
      await db.runAsync(
        'INSERT OR REPLACE INTO users (id, email, name, profile_json, is_dirty, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
        [user.id, user.email, user.name || '', JSON.stringify(user), isDirty]
      );
    });
  },

  async setUserProfileDirty(db: SQLite.SQLiteDatabase, isDirty: number) {
    return serializedWrite(async () => {
      await db.runAsync('UPDATE users SET is_dirty = ?, updated_at = CURRENT_TIMESTAMP', [isDirty]);
    });
  },

  async getUserProfile(db: SQLite.SQLiteDatabase) {
    const row = await db.getFirstAsync<{ profile_json: string }>(
      'SELECT profile_json FROM users LIMIT 1'
    );
    return row ? JSON.parse(row.profile_json) : null;
  },

  // Workout Plans
  async saveWorkoutPlans(db: SQLite.SQLiteDatabase, plans: any[]) {
    return serializedWrite(async () => {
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
    });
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
    return serializedWrite(async () => {
      // Always clear the existing session first to ensure only one "current" session is cached
      await db.runAsync('DELETE FROM active_session');

      if (!session) {
        return;
      }
      await db.runAsync(
        'INSERT OR REPLACE INTO active_session (id, plan_id, session_json, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)',
        [session.id, session.planId, JSON.stringify(session)]
      );
    });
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
    return serializedWrite(async () => {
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
    });
  },

  async getExerciseById(db: SQLite.SQLiteDatabase, id: string) {
    const row = await db.getFirstAsync<{ exercise_json: string }>(
      'SELECT exercise_json FROM exercises WHERE id = ?',
      [id]
    );
    return row ? JSON.parse(row.exercise_json) : null;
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
    return serializedWrite(async () => {
      await db.runAsync('DELETE FROM paused_workout');
    });
  },

  async clearExpiredPausedWorkouts(db: SQLite.SQLiteDatabase) {
    return serializedWrite(async () => {
      await db.runAsync('DELETE FROM paused_workout WHERE expires_at < datetime("now")');
    });
  },

  // Active Workout Session (Local-First)
  async updateActiveWorkoutState(db: SQLite.SQLiteDatabase, workoutState: any) {
    return serializedWrite(async () => {
      try {
        await db.runAsync(
          'UPDATE active_workout_session SET workout_state = ?, updated_at = CURRENT_TIMESTAMP',
          [JSON.stringify(workoutState)]
        );
      } catch (error) {
        console.error('[localDb] Failed to update active workout state:', error);
        throw error;
      }
    });
  },

  async checkActiveSessionExpiry(db: SQLite.SQLiteDatabase, timeoutHours: number = 4) {
    try {
      const row = await db.getFirstAsync<{
        id: string;
        session_id: string;
        session_data: string;
        raw_session_data: string | null;
        workout_state: string;
        started_at: string;
        updated_at: string;
        expired: number;
      }>(
        `SELECT *, COUNT(*) OVER() AS expired FROM active_workout_session 
         WHERE datetime(updated_at, '+' || ? || ' hours') < CURRENT_TIMESTAMP LIMIT 1`,
        [timeoutHours]
      );

      if (row && row.expired > 0) {
        console.log('[localDb] Found expired session. Processing partial submission.');
        const rawSession = row.raw_session_data ? JSON.parse(row.raw_session_data) : null;
        const session = JSON.parse(row.session_data);
        const workoutState = JSON.parse(row.workout_state);

        const startTime = workoutState.startTime || new Date(row.started_at).getTime();
        const finishTime = new Date(row.updated_at).getTime();
        const finalDuration = Math.max(1, Math.floor((finishTime - startTime) / 60000));

        // Format completed sets into payload
        const completedExercises = workoutState.sessionLogs || [];
        // Add current exercise if it has completed sets
        if (workoutState.currentExerciseSets && workoutState.currentExerciseId) {
          const completedCurrentSets = workoutState.currentExerciseSets.filter((s: any) => s.isCompleted);
          if (completedCurrentSets.length > 0) {
            completedExercises.push({
              workoutExerciseId: workoutState.currentExerciseId,
              duration: workoutState.workoutSeconds || 0,
              sets: completedCurrentSets.map((s: any, i: number) => ({
                setNumber: i + 1,
                weight: s.weight,
                reps: s.reps,
                isPR: false,
                duration: s.duration || 0,
                restDuration: s.restDuration || 0,
              }))
            });
          }
        }

        if (completedExercises.length > 0) {
          const payload = {
            planId: rawSession?.planId || session.id,
            week: rawSession?.week || 1,
            day: rawSession?.dayNumber || rawSession?.day || 1,
            startedAt: new Date(startTime).toISOString(),
            completedAt: new Date(finishTime).toISOString(),
            notes: `Auto-submitted partial session (expired). Duration: ${finalDuration}m.`,
            exercises: completedExercises.map((ex: any) => ({
              exerciseId: ex.workoutExerciseId || ex.exerciseId,
              timeSpentSec: ex.duration || 0,
              sets: ex.sets.map((s: any, idx: number) => ({
                setIndex: s.setNumber || idx + 1,
                weight: s.weight || 0,
                reps: s.reps || 0,
                rpe: s.rpe || 8,
              })),
            })),
          };

          // 1. ADD TO SYNC QUEUE
          await this.addToSyncQueue(db, payload);

          // 2. OPTIMISTIC UPDATE
          // Note: In localDbService, we can't easily import dailyActivityService without circular deps,
          // so we'll just save the daily activity directly or rely on the sync to pull it down later.
          // A direct insert into daily_activities is safest here.
          const today = new Date().toISOString().split('T')[0];
          const currentDaily = await db.getFirstAsync<{ active_minutes: number, workouts_count: number, calories_burned: number, exercises_count: number }>(
            'SELECT * FROM daily_activities WHERE date = ?', [today]
          );

          const estCal = finalDuration * 7;
          const exercisesCount = completedExercises.length;

          if (currentDaily) {
            await db.runAsync(
              'UPDATE daily_activities SET active_minutes = active_minutes + ?, workouts_count = workouts_count + 1, calories_burned = calories_burned + ?, exercises_count = exercises_count + ? WHERE date = ?',
              [finalDuration, estCal, exercisesCount, today]
            );
          } else {
            await db.runAsync(
              'INSERT INTO daily_activities (date, active_minutes, workouts_count, success_score, calories_burned, exercises_count) VALUES (?, ?, 1, 0, ?, ?)',
              [today, finalDuration, estCal, exercisesCount]
            );
          }
        }

        // Clean up
        await this.clearActiveWorkoutSession(db);
        return true; // Expired and processed
      }
      return false;
    } catch (err) {
      console.error('[localDb] Error checking expiry:', err);
      // Failsafe: if something breaks parsing, at least clear the dead session
      await this.clearActiveWorkoutSession(db);
      return true;
    }
  },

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
    return serializedWrite(async () => {
      await db.runAsync('DELETE FROM active_workout_session');
    });
  },

  // Sync Queue
  async addToSyncQueue(db: SQLite.SQLiteDatabase, payload: any, type = 'SESSION_COMPLETE') {
    return serializedWrite(async () => {
      const id = Math.random().toString(36).substring(7); // Simple random ID
      await db.runAsync(
        'INSERT INTO sync_queue (id, payload, type, retry_count, created_at) VALUES (?, ?, ?, 0, CURRENT_TIMESTAMP)',
        [id, JSON.stringify(payload), type]
      );
      return id;
    });
  },

  async getSyncQueue(db: SQLite.SQLiteDatabase) {
    const rows = await db.getAllAsync<{ id: string; payload: string; type: string; retry_count: number; created_at: string }>(
      'SELECT * FROM sync_queue ORDER BY created_at ASC'
    );
    return rows.map((row) => ({
      id: row.id,
      payload: JSON.parse(row.payload),
      type: row.type,
      retryCount: row.retry_count,
      createdAt: row.created_at,
    }));
  },

  async updateSyncQueueRetry(db: SQLite.SQLiteDatabase, id: string, retryCount: number) {
    return serializedWrite(async () => {
      await db.runAsync('UPDATE sync_queue SET retry_count = ? WHERE id = ?', [retryCount, id]);
    });
  },

  async removeFromSyncQueue(db: SQLite.SQLiteDatabase, id: string) {
    return serializedWrite(async () => {
      await db.runAsync('DELETE FROM sync_queue WHERE id = ?', [id]);
    });
  },

  // Daily Activities
  async saveDailyActivity(db: SQLite.SQLiteDatabase, activity: any) {
    return serializedWrite(async () => {
      await db.runAsync(
        `INSERT OR REPLACE INTO daily_activities (date, active_minutes, workouts_count, success_score, calories_burned, exercises_count, hourly_distribution, updated_at) 
               VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
          activity.date,
          activity.activeMinutes,
          activity.workoutsCount,
          activity.successScore,
          activity.caloriesBurned || 0,
          activity.exercisesCount || 0,
          activity.hourlyDistribution ? JSON.stringify(activity.hourlyDistribution) : null,
        ]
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
