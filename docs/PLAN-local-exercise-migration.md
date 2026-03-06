# PLAN-local-exercise-migration.md

## Overview
Transition the "Exercise" screen and workout search to be local-first, using the established SQLite `exercises` table. This ensures speed, offline reliability, and proper data display (metadata/GIFs) even when the backend response is incomplete.

## User Review Required
> [!IMPORTANT]
> - **Search**: Local results will appear instantly. API results will populate 500ms later and merge/append to ensure the user gets the best of both.
> - **Hydration**: All exercises in a workout session will have their metadata (instructions, muscles, GIFs) hydrated from the local DB immediately upon session start.

## Proposed Changes

### [Service] Local Database
#### [MODIFY] [localDbService.ts](file:///home/fugitora/Projects/Kora/kora_front_expo/services/localDbService.ts)
- Add `getExerciseById(db, id)`: Fetches a single exercise from the `exercises` table.
- Update `searchExercisesLocally`: Ensure it returns the full `exercise_json` parsed.

### [Hook] Local Data Access
#### [MODIFY] [useLocalData.ts](file:///home/fugitora/Projects/Kora/kora_front_expo/hooks/useLocalData.ts)
- Expose `getExerciseById`.

### [App] Exercise Session
#### [MODIFY] [exercise.tsx](file:///home/fugitora/Projects/Kora/kora_front_expo/app/exercise.tsx)
- In `loadData`, after session mapping:
    - Iterate through `currentExercise` and `upcomingExercises`.
    - If metadata (GIFs/instructions) is missing, attempt to fetch it from the local DB using the exercise ID.
    - Update the session state with hydrated data.

### [App] Workout Search
#### [MODIFY] [workout.tsx](file:///home/fugitora/Projects/Kora/kora_front_expo/app/(tabs)/workout.tsx)
- Optimize `searchExercisesAsync`:
    - Display local results immediately.
    - Debounce the API call slightly more or only trigger if local results are few/missing.
    - Merge results carefully to avoid duplicates.

## Verification Plan

### Automated Tests
- N/A (Manual visual verification preferred for UI state).

### Manual Verification
1. **Offline Search**: Turn off internet, search for an exercise. It should appear immediately if synced before.
2. **Offline Start**: Start a workout while offline. Confirm GIFs and instructions appear (if previously cached/synced).
3. **Cache Status**: Verify in the "Exercise Debugger" that items show as "Cached" and then appear correctly in the main workout flow.
