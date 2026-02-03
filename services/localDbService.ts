import * as SQLite from 'expo-sqlite';

export const DATABASE_NAME = 'flex.db';

export async function migrateDbIfNeeded(db: SQLite.SQLiteDatabase) {
    const DATABASE_VERSION = 2;
    let { user_version: currentDbVersion } = await db.getFirstAsync<{ user_version: number }>(
        'PRAGMA user_version'
    ) || { user_version: 0 };

    console.log(`[localDb] Current DB version: ${currentDbVersion}`);

    if (currentDbVersion >= DATABASE_VERSION) {
        return;
    }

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

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
    console.log('[localDb] Database migrations completed.');
}

export const localDbService = {
    // User Profile
    async saveUserProfile(db: SQLite.SQLiteDatabase, user: any) {
        await db.runAsync(
            'INSERT OR REPLACE INTO users (id, email, name, profile_json, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)',
            [user.id, user.email, user.name || '', JSON.stringify(user)]
        );
    },

    async getUserProfile(db: SQLite.SQLiteDatabase) {
        const row = await db.getFirstAsync<{ profile_json: string }>('SELECT profile_json FROM users LIMIT 1');
        return row ? JSON.parse(row.profile_json) : null;
    },

    // Workout Plans
    async saveWorkoutPlans(db: SQLite.SQLiteDatabase, plans: any[]) {
        for (const plan of plans) {
            await db.runAsync(
                'INSERT OR REPLACE INTO workout_plans (id, user_id, name, status, plan_json, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
                [plan.id, plan.userId || '', plan.name, plan.status, JSON.stringify(plan)]
            );
        }
    },

    async getWorkoutPlans(db: SQLite.SQLiteDatabase) {
        const rows = await db.getAllAsync<{ plan_json: string }>('SELECT plan_json FROM workout_plans');
        return rows.map(row => JSON.parse(row.plan_json));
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
        const row = await db.getFirstAsync<{ session_json: string }>('SELECT session_json FROM active_session LIMIT 1');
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
        const row = await db.getFirstAsync<{ value_json: string }>('SELECT value_json FROM analytics_cache WHERE key = ?', [key]);
        return row ? JSON.parse(row.value_json) : null;
    },

    async clearDatabase(db: SQLite.SQLiteDatabase) {
        await db.execAsync(`
            DELETE FROM users;
            DELETE FROM workout_plans;
            DELETE FROM active_session;
            DELETE FROM analytics_cache;
            DELETE FROM exercises;
        `);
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
                    JSON.stringify(ex)
                ]
            );
        }
    },

    async searchExercisesLocally(db: SQLite.SQLiteDatabase, query: string) {
        const rows = await db.getAllAsync<{ exercise_json: string }>(
            'SELECT exercise_json FROM exercises WHERE name LIKE ? LIMIT 50',
            [`%${query}%`]
        );
        return rows.map(row => JSON.parse(row.exercise_json));
    }
};

