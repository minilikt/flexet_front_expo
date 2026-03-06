# PLAN: Expo App Size Optimization

## Overview
Reduce the app footprint by auditing assets, dependencies, and build configurations.

## Phase 1: Audit (Complete)
- [x] List assets and check sizes
- [x] Identify heavy dependencies (`react-native-chart-kit`)
- [x] Check build settings (`eas.json`)

## Phase 2: Implementation
### Task 1: Asset Optimization
- Compress PNGs and convert to WebP.
- Remove redundant icon files.

### Task 2: Dependency Cleanup
- Deduplicate `lucide-react-native` and `react-native-svg` versions if necessary.
- Evaluate replacing `react-native-chart-kit`.

### Task 3: Build Refinement
- [/] Retain `apk` for production in `eas.json`.
- [x] Add `babel-plugin-transform-remove-console`.

## Phase 3: Verification
- Measure size using `react-native-bundle-visualizer`.
- Verify UI and functionality.
