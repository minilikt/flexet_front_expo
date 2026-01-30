# PLAN: Home Screen Real Data Integration

Goal: Transition the home screen from static mock data to real-time database data while preserving mock data for fallback/testing and implementing a responsive greeting font strategy.

## 🔴 Phase 1: Context & Discovery
- [x] Analyze current `index.tsx` implementation (partially implemented)
- [x] Analyze `header.tsx` font scaling logic (partially implemented)
- [x] Verify backend API alignment for `/auth/me` and `/analytics/summary`

## 🛠 Phase 2: Backend API Refinement
- [x] Standardize `/api/auth/me` response format (Completed)
- [ ] Verify `/api/user/profile` data structure consistency with frontend mapper

## 🎨 Phase 3: Frontend Data Layer
- [x] Implement `homeService.ts` for dashboard and profile fetching (Completed)
- [ ] Refine `homeDataMapper.ts` to:
    - [ ] Ensure full mapping of all homepage sections (Gyms, Action Cards)
    - [ ] Handle missing name/avatar with robust fallbacks
- [ ] Preserve original `MOCK_DATA` in a dedicated `utils/mockData.ts` or as a persistent constant in `index.tsx`

## ✨ Phase 4: Font Scaling Strategy
- [ ] Refine `calculateFontSize` in `header.tsx`:
    - [ ] 1-8 chars: 32px
    - [ ] 9-12 chars: 28px
    - [ ] 13-16 chars: 24px
    - [ ] 17-20 chars: 20px
    - [ ] >20 chars: 18px + Ellipsis
- [ ] Verify `adjustsFontSizeToFit` and `numberOfLines={1}` behavior on both iOS and Android

## 🚀 Phase 5: UI Integration
- [ ] Update `index.tsx` to:
    - [ ] Use `fetchData` on mount with `isLoading` state
    - [ ] Use `mapHomeData` for state injection
    - [ ] Implement robust error boundary/retry UI
    - [ ] Ensure `MOCK_DATA` is used as the initial state or strict fallback

## ✅ Phase 6: Verification Plan
- [ ] **Data Integrity**: Verify streak and progress percentages match DB values
- [ ] **Responsive UI**: Test with various name lengths (Ali, Christopher, Bartholomew-Alexander)
- [ ] **Fallback**: Simulate API failure and verify mock data visibility
- [ ] **Performance**: Ensure no redundant re-renders on dashboard update
