# Local Storage Architecture

> **Last Updated:** 2026-02-08  
> **Database Version:** 2  
> **Database Name:** `flex.db`

## Overview

The Flex app uses a **multi-layered storage architecture** to provide offline-first functionality:

1. **SQLite Database** - Primary data cache (user, workouts, analytics)
2. **SecureStore** - Encrypted authentication tokens
3. **FileSystem** - Local images and GIF caching

---

## 1. SQLite Database (`flex.db`)

### Database Schema

#### Table: `users`

**Purpose:** Cache user profile data for offline access

| Column         | Type          | Description              |
| -------------- | ------------- | ------------------------ |
| `id`           | TEXT (PK)     | User ID                  |
| `email`        | TEXT (UNIQUE) | User email               |
| `name`         | TEXT          | User display name        |
| `profile_json` | TEXT          | Full user object as JSON |
| `updated_at`   | DATETIME      | Last sync timestamp      |

**Stored Data:**

- User profile (name, email, avatar, localAvatar)
- Physical stats (age, height, weight, goalWeight)
- Preferences (goal, trainingLevel, gender)
- Workout days schedule

**Missing/Not Stored:**

- ❌ User preferences history
- ❌ Notification settings
- ❌ App theme preference

---

#### Table: `workout_plans`

**Purpose:** Cache all workout plans for offline browsing

| Column       | Type      | Description                    |
| ------------ | --------- | ------------------------------ |
| `id`         | TEXT (PK) | Plan ID                        |
| `user_id`    | TEXT      | Owner user ID                  |
| `name`       | TEXT      | Plan name                      |
| `status`     | TEXT      | Plan status (ACTIVE/INACTIVE)  |
| `plan_json`  | TEXT      | Full plan object with sessions |
| `updated_at` | DATETIME  | Last sync timestamp            |

**Stored Data:**

- All user workout plans
- Plan sessions and exercises
- Plan metadata (name, status, duration)

**Missing/Not Stored:**

- ❌ Plan creation/modification history
- ❌ Plan sharing/collaboration data
- ❌ Plan templates library

---

#### Table: `active_session`

**Purpose:** Cache the current workout session

| Column         | Type      | Description         |
| -------------- | --------- | ------------------- |
| `id`           | TEXT (PK) | Session ID          |
| `plan_id`      | TEXT      | Associated plan ID  |
| `session_json` | TEXT      | Full session object |
| `updated_at`   | DATETIME  | Last sync timestamp |

**Stored Data:**

- Current active workout session
- Exercise list with sets/reps/weights
- Session progress and completion status

**Missing/Not Stored:**

- ❌ Session history (only current session cached)
- ❌ Partial session drafts
- ❌ Session notes/comments

**⚠️ Important:** Only ONE active session is cached at a time. Previous session is cleared on new session sync.

---

#### Table: `analytics_cache`

**Purpose:** Cache analytics data for offline viewing

| Column       | Type      | Description                      |
| ------------ | --------- | -------------------------------- |
| `key`        | TEXT (PK) | Cache key (e.g., `summary_Week`) |
| `value_json` | TEXT      | Analytics data as JSON           |
| `updated_at` | DATETIME  | Last sync timestamp              |

**Stored Data (by key):**

- `summary_Week` - Weekly analytics summary
- `muscles_Week` - Muscle distribution data
- `trends_Weight_Week` - Weight trend chart data
- `trends_Calories_Week` - Calories trend chart data
- `trends_Time_Week` - Active time trend chart data

**Missing/Not Stored:**

- ❌ Month/Year analytics (only Week cached)
- ❌ Heatmap data (180 days)
- ❌ Personal records (best lifts)
- ❌ Streak data
- ❌ Last workout details

---

#### Table: `exercises`

**Purpose:** Global exercise library cache

| Column          | Type      | Description                        |
| --------------- | --------- | ---------------------------------- |
| `id`            | TEXT (PK) | Exercise ID                        |
| `name`          | TEXT      | Exercise name                      |
| `category`      | TEXT      | Exercise category                  |
| `muscles`       | TEXT      | Target muscles (JSON array)        |
| `equipment`     | TEXT      | Required equipment (JSON array)    |
| `gif_url`       | TEXT      | Exercise GIF URL                   |
| `instructions`  | TEXT      | Exercise instructions (JSON array) |
| `exercise_json` | TEXT      | Full exercise object               |
| `updated_at`    | DATETIME  | Last sync timestamp                |

**Stored Data:**

- First 100 exercises from backend
- Exercise metadata and instructions
- GIF URLs (actual GIFs cached separately)

**Missing/Not Stored:**

- ❌ Full exercise library (only 100 cached)
- ❌ User-created custom exercises
- ❌ Exercise favorites/bookmarks

---

## 2. SecureStore (Encrypted)

**Purpose:** Secure storage for authentication tokens

### Stored Keys

| Key            | Type | Description              |
| -------------- | ---- | ------------------------ |
| `accessToken`  | JWT  | Short-lived access token |
| `refreshToken` | JWT  | Long-lived refresh token |

**Security:**

- ✅ Hardware-backed encryption on iOS
- ✅ Keychain on iOS, EncryptedSharedPreferences on Android
- ✅ Tokens cleared on logout

**Missing/Not Stored:**

- ❌ User password (never stored)
- ❌ Biometric authentication data

---

## 3. FileSystem Storage

**Purpose:** Local file caching for images and GIFs

### Directory Structure

```
{FileSystem.documentDirectory}/
├── profile_*.jpg          # User profile images
└── cache_*.gif            # Exercise GIF cache
```

### Cached Files

#### Profile Images

- **Path Pattern:** `profile_{timestamp}.jpg`
- **Purpose:** Local avatar storage
- **Lifecycle:** Deleted when new avatar uploaded

#### Exercise GIFs

- **Path Pattern:** `cache_{filename}.gif`
- **Purpose:** Offline exercise demonstrations
- **Caching Strategy:** Background pre-fetch for active plan
- **Lifecycle:** Persists until app reinstall

**Missing/Not Stored:**

- ❌ Workout session photos/videos
- ❌ Progress photos
- ❌ Downloaded workout plans (PDF/exports)

---

## Sync Strategy

### Sync Flow

```mermaid
graph TD
    A[App Launch] --> B[Load Local Data]
    B --> C[Display UI Immediately]
    C --> D[Background Sync]
    D --> E[Fetch from Backend]
    E --> F[Update SQLite]
    F --> G[Refresh UI]

    H[User Action] --> I[Optimistic Update]
    I --> J[Update Local DB]
    J --> K[Sync to Backend]
    K --> L{Success?}
    L -->|Yes| M[Confirm Update]
    L -->|No| N[Rollback/Retry]
```

### Sync Operations

| Operation           | Trigger                  | Frequency        |
| ------------------- | ------------------------ | ---------------- |
| `syncProfile`       | App launch, profile edit | On-demand        |
| `syncWorkoutPlans`  | App launch, plan change  | On-demand        |
| `syncActiveSession` | Session start/update     | Real-time        |
| `syncAnalytics`     | Tab switch to Analytics  | On-demand        |
| `syncTrends`        | Analytics view           | On-demand        |
| `syncExercises`     | App launch               | Once per session |

### Pre-fetching Strategy

**GIF Pre-fetching:**

1. Active workout plan exercises → High priority
2. Current session exercises → Immediate
3. First 100 global exercises → Background

---

## Data Gaps & Recommendations

### ❌ Critical Missing Data

1. **Heatmap Data (180 days)**
   - Currently fetched on-demand
   - **Recommendation:** Cache in `analytics_cache` with key `heatmap_180d`

2. **Personal Records (Best Lifts)**
   - Not cached locally
   - **Recommendation:** Add to `analytics_cache` with key `personal_records`

3. **Streak Data**
   - Not cached locally
   - **Recommendation:** Add to `analytics_cache` with key `streak_data`

4. **Last Workout Details**
   - Not cached for home screen
   - **Recommendation:** Add to `analytics_cache` with key `last_workout`

5. **Session History**
   - Only current session cached
   - **Recommendation:** Create new table `session_history` with last 30 sessions

### ⚠️ Partial Coverage

1. **Analytics Time Ranges**
   - Only "Week" cached, not "Month" or "Year"
   - **Recommendation:** Cache all time ranges with separate keys

2. **Exercise Library**
   - Only 100 exercises cached
   - **Recommendation:** Implement pagination or increase limit to 500

### ✅ Well Covered

- User profile data
- Workout plans
- Active session
- Weekly analytics trends
- Exercise GIFs for active plan

---

## Database Maintenance

### Clear Database

```typescript
await localDbService.clearDatabase(db);
```

**Clears:**

- All users
- All workout plans
- Active session
- Analytics cache
- Exercise library

**Preserves:**

- SecureStore tokens (must clear separately)
- FileSystem images/GIFs (must delete separately)

### Migration System

**Current Version:** 2

**Migration History:**

- **v0 → v1:** Initial schema (users, workout_plans, active_session, analytics_cache)
- **v1 → v2:** Added exercises table

**Adding New Migration:**

1. Increment `DATABASE_VERSION` in `localDbService.ts`
2. Add migration block in `migrateDbIfNeeded()`
3. Update `PRAGMA user_version`

---

## Usage Examples

### Read from Local Cache

```typescript
import { useLocalData } from '@/hooks/useLocalData';

const { getProfile, getAnalytics, getActivePlan } = useLocalData();

// Get cached profile
const profile = await getProfile();

// Get cached analytics
const summary = await getAnalytics('summary_Week');

// Get active plan
const plan = await getActivePlan();
```

### Sync from Backend

```typescript
import { useLocalData } from '@/hooks/useLocalData';

const { sync } = useLocalData();

// Full sync (all data)
await sync();
```

### Direct Database Access

```typescript
import { useSQLiteContext } from 'expo-sqlite';
import { localDbService } from '@/services/localDbService';

const db = useSQLiteContext();

// Save custom data
await localDbService.saveAnalytics(db, 'custom_key', { data: 'value' });

// Read custom data
const data = await localDbService.getAnalytics(db, 'custom_key');
```

---

## Performance Considerations

### Database Size

**Current Estimates:**

- Users: ~5 KB per user
- Workout Plans: ~50-200 KB per plan
- Active Session: ~20-50 KB
- Analytics Cache: ~10-30 KB per key
- Exercises: ~2 KB per exercise (200 KB for 100)

**Total Estimated:** ~500 KB - 1 MB

### GIF Cache Size

**Estimates:**

- Average GIF: 500 KB - 2 MB
- Active plan: ~20-40 exercises = 10-80 MB
- Global 100 exercises: 50-200 MB

**⚠️ Recommendation:** Implement cache size limit and LRU eviction

---

## Troubleshooting

### Common Issues

**Issue:** Data not syncing

- **Check:** Network connectivity
- **Check:** Auth token validity
- **Solution:** Call `sync()` manually

**Issue:** Stale data displayed

- **Check:** `updated_at` timestamps
- **Solution:** Clear cache and re-sync

**Issue:** Database locked

- **Check:** Multiple concurrent writes
- **Solution:** Use transaction batching

**Issue:** GIFs not loading

- **Check:** FileSystem permissions
- **Check:** Disk space availability
- **Solution:** Re-download GIFs

---

## API Reference

### `localDbService`

| Method                              | Description             |
| ----------------------------------- | ----------------------- |
| `saveUserProfile(db, user)`         | Save user profile       |
| `getUserProfile(db)`                | Get cached user         |
| `saveWorkoutPlans(db, plans)`       | Save all plans          |
| `getWorkoutPlans(db)`               | Get all cached plans    |
| `getActiveWorkoutPlan(db)`          | Get active plan         |
| `saveActiveSession(db, session)`    | Save current session    |
| `getActiveSession(db)`              | Get current session     |
| `saveAnalytics(db, key, data)`      | Save analytics data     |
| `getAnalytics(db, key)`             | Get analytics data      |
| `saveExercises(db, exercises)`      | Save exercise library   |
| `searchExercisesLocally(db, query)` | Search cached exercises |
| `clearDatabase(db)`                 | Clear all tables        |

### `syncService`

| Method                      | Description           |
| --------------------------- | --------------------- |
| `syncAll(db)`               | Full sync (all data)  |
| `syncProfile(db)`           | Sync user profile     |
| `syncWorkoutPlans(db)`      | Sync workout plans    |
| `syncActiveSession(db)`     | Sync active session   |
| `syncAnalytics(db, filter)` | Sync analytics        |
| `syncTrends(db, filter)`    | Sync trend charts     |
| `syncExercises(db)`         | Sync exercise library |

### `imageService`

| Method                   | Description              |
| ------------------------ | ------------------------ |
| `pickImage()`            | Pick image from library  |
| `saveImageLocally(uri)`  | Save image to FileSystem |
| `deleteLocalImage(path)` | Delete local image       |
| `isGifCached(url)`       | Check if GIF cached      |
| `cacheGif(url)`          | Download and cache GIF   |
| `getLocalGifPath(url)`   | Get local GIF path       |

---

## Future Improvements

### High Priority

1. ✅ Cache heatmap data (180 days)
2. ✅ Cache personal records
3. ✅ Cache streak data
4. ✅ Cache last workout details
5. ✅ Implement session history table

### Medium Priority

6. ⚠️ Cache Month/Year analytics
7. ⚠️ Implement GIF cache size limit
8. ⚠️ Add offline queue for failed syncs
9. ⚠️ Implement incremental sync (delta updates)

### Low Priority

10. 💡 Add user preferences table
11. 💡 Cache exercise favorites
12. 💡 Implement data export/import
13. 💡 Add database encryption
