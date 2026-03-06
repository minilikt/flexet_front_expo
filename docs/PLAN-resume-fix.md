# PLAN-resume-fix - Workout Resume Logic Audit & Repair

## 1. Problem Definition
The "Resume Workout" functionality is inconsistently restoring state. Even after previous attempts to serialize database writes and fix mapping logic, the user reports the workout "starts from the beginning" when resumed.

### Identified Risks
- **ID Mismatch**: Divergent index generation logic between `mapWorkoutSession`, `mapLocalSessionToWorkout`, and `mapWorkoutSessionWithProgress`.
- **Race Conditions**: `sync()` call in `loadData` might be overwriting `active_workout_session` before registration is complete.
- **State Serialization**: `updateActiveWorkoutState` only updates the blob, but if the `raw_session_data` is missing, `loadData` falling back to default mapping.

## 2. Proposed Audit Steps

### Phase 1: Context Verification
- [ ] Add deep logging to `exercise.tsx` `loadData` to see exactly which Stage (1-4) is triggered on resume.
- [ ] Log the `currentExerciseId` and `completedExerciseIds` retrieved from `active_workout_session`.
- [ ] Log the IDs of the exercises in the `rawSession` during re-mapping.

### Phase 2: Implementation Adjustments
- [ ] **ID Standardization**: Centralize ID generation logic to ensure `workoutExerciseId` or `exerciseId-index` is used consistently across all mappers.
- [ ] **Sync Protection**: Prevent `sync()` from updating/overwriting the active session if a local session was already found in Stage 1.
- [ ] **Persistence Hardening**: Ensure `saveActiveWorkoutSession` is called after EVERY exercise switch, not just via debounce, to capture the transition instantly.

## 3. Verification Checklist
- [ ] Start a Plan-based workout.
- [ ] Complete 1 exercise.
- [ ] Swipe to 2nd exercise.
- [ ] Close App.
- [ ] Resume from Dashboard.
- [ ] Verify: 2nd exercise is active.
- [ ] Verify: 1st exercise is in the "Finished" list (not upcoming).
