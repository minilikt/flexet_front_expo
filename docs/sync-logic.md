# Synchronization Logic

This document outlines the logic and mechanisms for synchronizing data between the Kora mobile application and the backend.

## Architecture Overview

Kora follows an **offline-first** architecture. The local SQLite database (`flex.db`) is the primary source of truth for the UI, while the backend serves as the central repository for data persistence and cross-device consistency.

### Key Components

- **`syncService.ts`**: The central orchestrator for all sync operations.
- **`localDbService.ts`**: Manages the local SQLite database and the `sync_queue` (outbox pattern).
- **`logService.ts`**: Specifically handles the submission of workout sessions and queuing them for offline sync if needed.
- **`auth.tsx` (Context)**: Triggers synchronization based on application lifecycle events.

---

## What is Synced?

### Outgoing Data (Frontend → Backend)
Data is pushed to the backend via the `sync_queue` table in SQLite:
- **`SESSION_COMPLETE`**: Full workout data, including exercises, sets (reps, weight, RPE), and duration.
- **`PROFILE_UPDATE`**: Updates to user profile fields (e.g., BMI, preferred workout days).

### Incoming Data (Backend → Frontend)
The sync process fetches and updates the following local tables:
- **Profile**: Basic user details and settings.
- **Workout Plans**: Active and historical training plans, including their full structure (weeks, sessions).
- **Active Session**: The current "in-progress" session state stored on the server.
- **Analytics**: 
  - Summary & Muscle Distribution (Day, Week, Month, Year).
  - Performance Trends (Weight, Tonnage, Calories, Time).
  - Personal Records (PRs) and Streaks.
  - Activity Heatmap and Profile Statistics.
- **Metadata**: Exercise libraries and GIF URLs for caching.

---

## When Does it Sync? (Triggers)

1. **Authentication Events**:
   - **Login**: A full sync is performed immediately after successful login.
   - **Registration**: Sync happens as the final step of the onboarding process.
2. **App Lifecycle**:
   - **App Launch**: A full sync is triggered in the background when the app starts.
   - **Foreground/Resume**: When the app returns from the background, it immediately processes the `sync_queue` and triggers a lite sync.
3. **Timed Events**:
   - **Periodic**: The app performs a "lite" sync every **15 minutes** while it is in the foreground.
   - **Throttling**: To prevent excessive battery and data usage, automated syncs are throttled to a minimum of **5 minutes** apart.
4. **Action-Driven**:
   - **Session Completion**: When a user finishes a workout, the app attempts to submit it. If it fails due to network issues, it is added to the `sync_queue`.
   - **Manual**: Users can trigger a sync manually (e.g., via a "Sync" button in debug or settings).

---

## How it Syncs (Mechanism)

### 1. The Outbox Pattern (`sync_queue`)
When a user performs an action that needs to be sent to the backend (like finishing a workout), the app first tries to send it. If the request fails (network error), the data is serialized and stored in the `sync_queue` table.
- Each item has a `retry_count`.
- Items are processed in chronological order (`created_at`).
- If an item fails repeatedly (e.g., > 5 retries), it may be discarded to avoid blocking the queue.

### 2. The Sync Stages
The `syncAll` function executes in priority-based stages:
1.  **Process Sync Queue**: Send all pending local changes to the backend first.
2.  **Core Data**: Fetch updated Profile, Plans, and Active Session.
3.  **Analytics**: Fetch all historical and trend data.
4.  **Assets**: Parallel download/caching of exercise metadata and GIFs.

### 3. Lite vs. Full Sync
- **Full Sync**: Performed during login or app launch. Fetches all analytics ranges and all exercise metadata.
- **Lite Sync**: Performed periodically or on resume. Only fetches recent analytics (Day/Week) and processes the queue.

---

## Why it Syncs (Goals)

- **Offline Independence**: Users should be able to track their entire workout without any internet connection.
- **Data Integrity**: Ensuring that partial progress is not lost (e.g., auto-submitting expired sessions from local storage).
- **Cross-Platform Consistency**: Allowing users to switch devices and see their progress instantly.
- **Heavier Calculations**: The backend performs complex calculations for streaks, PRs, and volume trends, which are then cached locally for instant UI rendering.
