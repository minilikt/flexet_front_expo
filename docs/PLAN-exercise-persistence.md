# PLAN-exercise-persistence.md

## Overview
Implement a robust persistence layer and an auto-expiry system for workout sessions. The goal is to ensure parity between the current app state and local storage, allowing seamless "crash recovery" and managed session lifecycles (4-hour limit).

## User Review Required
> [!IMPORTANT]
> - **Granularity**: We will save the session state whenever a set is updated and periodically (heartbeat) to disk. We will use SQL `UPDATE` instead of `REPLACE` to conceptually maintain the same record.
> - **Auto-Expiry**: Check will occur on app launch or when focusing the Workout/Exercise screen. If > 4h has passed since last activity, the session will be closed as "Skipped".

## Proposed Changes

### [Service] Local Database
#### [MODIFY] [localDbService.ts](file:///home/fugitora/Projects/Kora/kora_front_expo/services/localDbService.ts)
- Implement `updateActiveWorkoutState(db, sessionId, workoutState)`: Efficiently updates only the JSON state of an active session.
- Implement `getExpiredSessions(db, timeoutHours)`: Identifies sessions older than 4 hours.

### [Service] Sync / Workout Logic
#### [NEW] [workoutPersistenceService.ts](file:///home/fugitora/Projects/Kora/kora_front_expo/services/workoutPersistenceService.ts)
- Logic to handle session expiry and "skipped" status mapping.
- Centralize periodic save logic.

### [App] Exercise Page
#### [MODIFY] [exercise.tsx](file:///home/fugitora/Projects/Kora/kora_front_expo/app/exercise.tsx)
- Add a "Heartbeat" `useEffect`: Auto-save the current `workoutSeconds` and state every 60 seconds.
- Ensure `onSetToggle` and `onExerciseComplete` trigger an immediate `saveActiveWorkoutSession`.
- Logic on `componentDidMount` to check if the session has expired and show a cleanup alert.

### [App] Workout Hub
#### [MODIFY] [workout.tsx](file:///home/fugitora/Projects/Kora/kora_front_expo/app/(tabs)/workout.tsx)
- Perform the same "expiry check" here so the user doesn't see a "Resume" button for a dead session.

## Verification Plan

### Automated Tests
- N/A (Manual state verification).

### Manual Verification
1. **Crash Simulation**: Start workout, log 2 sets, force close app. Re-open and confirm sets & timer are restored.
2. **Expiry Test**: Manually set a session's `updated_at` to 5 hours ago in the Storage Debugger. Return to Workout tab and confirm it auto-closes/notifies user.
3. **Partial Submission**: Confirm that an auto-closed session appears in history as "Skipped" or with its logged sets correctly representing the partial work.
