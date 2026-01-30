# PLAN-exercise-details

> **Status**: APPROVED
> **Goal**: Replace the "Rename/Delete" menu on exercises with a comprehensive "Exercise Detail" bottom sheet.
> **Design Philosophy**: UI/UX Pro Max (Clean, Informative, Interactive)

## 1. Context & Objective
The user wants to remove the ability to rename/delete exercises from the workout list. Instead, the "three dots" (more) interaction should open a **Bottom Sheet** displaying detailed information about the exercise.

**Why?**
- Prevents accidental deletion/editing.
- Provides immediate value (instructions, stats) without leaving the context.
- Enhances the "Premium" feel of the app.

## 2. UI/UX Design (Pro Max)

### Interaction
- **Trigger**: Tap on the "Three Dots" icon on `ExerciseCard`.
- **Animation**: Bottom sheet slides up with a spring animation (damping: 20).
- **Dismiss**: Drag down or tap overlay.

### Visual Hierarchy (Top to Bottom)
1.  **Grab Handle**: Subtle pill indicator at the top.
2.  **Header**:
    *   **Title**: Large, bold (e.g., "Barbell Bench Press").
    *   **Category/Type**: Subtext (e.g., "Strength • Chest").
    *   **Close Button**: X icon on the right (optional, if drag to close exists).
3.  **Quick Stats (Horizontal Scroll or Grid)**:
    *   🔥 **Burn**: "~45 kcal"
    *   ⏱️ **Duration**: "5 min"
    *   🏆 **PR**: "100kg" (Mock/Calculated)
4.  **Tags (Pills)**:
    *   Primary Muscle (Blue filled)
    *   Secondary Muscles (Gray outline)
    *   Equipment (Gray filled)
5.  **Visual Instructions**:
    *   Placeholder for GIF/Video or Anatomical Chart (use `ExerciseImage` or new component).
6.  **Instructions/Notes**:
    *   Expandable text area or bullet points.
    *   "Keep back flat", "Drive through heels", etc.

## 3. Technical Implementation

### Components

#### [NEW] `components/workout/ExerciseDetailSheet.tsx`
- **Props**:
    - `isVisible`: boolean
    - `onClose`: () => void
    - `exercise`: `ExerciseCardData` (extended with description/instructions)
- **Tech**: `Modal` (React Native) + `Animated` (Spring) or `rn-reanimated` if installed. We will use standard `Modal` with `Animated.View` for simplicity and performance compatibility unless `react-native-reanimated` is preferred.
- **Styling**: `nativewind` classes.
    - `absolute bottom-0 w-full bg-background rounded-t-3xl shadow-xl`

#### [MODIFY] `components/workout/exercise.cards.tsx`
- **Remove**: `Link` to rename/delete (or the `Popover`/`Menu` logic).
- **Add**: `onInfoPress` callback prop.
- **Update**: Trigger `onInfoPress` when the three-dots icon is tapped.

#### [MODIFY] `app/(tabs)/workout.tsx`
- **State**: `selectedExercise` (ExerciseCardData | null), `isDetailSheetVisible` (boolean).
- **Render**: Conditionally render `<ExerciseDetailSheet />` when visible.
- **Logic**: Fetch extra details (instruction, specific stats) if not available in the list data (optional for v1).

## 4. Work Items

### Phase 1: Component Construction
- [ ] Create `ExerciseDetailSheet` component shell.
- [ ] Implement slide-up animation.
- [ ] Design the layout (Header, Stats, Tags).

### Phase 2: Integration
- [ ] Update `ExerciseCard` to accept and fire `onMorePress`.
- [ ] Connect `workout.tsx` to handle the selection state.
- [ ] Pass real data from the card to the sheet.

### Phase 3: Polish (Pro Max)
- [ ] Add "Glass" effect to the sheet background (if supported).
- [ ] Add "Impact" haptic feedback on opening.
- [ ] Ensure "Dark Mode" compatibility (colors from `nativewind`).

## 5. Verification
- **Manual Test**: Tap 3 dots -> Sheet opens.
- **Manual Test**: Drag down -> Sheet closes.
- **Visual Check**: Dark mode colors look premium (slate-900 bg, slate-800 accents).
- **Data Check**: Correct exercise title and stats are shown.
