# Plan - Real Data Integration for Analytics

This plan outlines the steps to replace the hardcoded "realistic" data in the `Analytics.tsx` component with real data fetched from the backend.

## Phase 0: Socratic Gate (Clarifications Required)

Before proceeding, we need to clarify the following:

1.  **Calories Data**: How should we calculate "Calories burned"? 
    - Option A: Logged manually by users as a `MetricEvent`.
    - Option B: Derived automatically from `WorkoutSessionLog.durationMinutes` (e.g., `duration * intensity_factor`).
    - Option C: A combination of both.
2.  **Active Hours**: Should "Active Hours" be simply the sum of `durationMinutes` from `WorkoutSessionLog`?
3.  **Time Filtering Strategy**: The UI supports "Week", "Month", "Year", and "All".
    - Should the backend perform all aggregations (recommended for performance)?
    - Or should we fetch raw logs and aggregate on the frontend (easier for small datasets but doesn't scale)?
4.  **Goal Progress**: Is the existing calculation (`completedSessions / totalSessions` in active plan) sufficient for the "Goal Progress" metric in the UI?

## Phase 1: Backend Enhancements

### Analytics Controller & Routes
- [ ] Update `getDashboardSummary` to accept a `timeFilter` query parameter.
- [ ] Update `getMuscleDistribution` to accept a `timeFilter` query parameter.
- [ ] Enhance `getDashboardSummary` to include:
    - Calories burned calculation.
    - Active hours calculation.
- [ ] Create a new endpoint `GET /analytics/trends` to provide time-series data for the Line Charts (Weight, Calories, Time).

## Phase 2: Frontend Implementation

### Service Layer
- [ ] Create `c:\Projects\New folder\flex\front\services\analyticsService.ts`.
- [ ] Implement methods:
    - `getSummary(timeFilter: TimeFilter)`
    - `getMuscleDistribution(timeFilter: TimeFilter)`
    - `getTrends(metric: MetricFilter, timeFilter: TimeFilter)`

### UI Layer (`Analytics.tsx`)
- [ ] Replace `chartDataByMetricAndTime`, `bodyPartDataByTimeFilter`, and `metricsDataByTimeFilter` with state populated from API calls.
- [ ] Implement `useEffect` hooks to fetch data whenever `activeTimeFilter` or `activeMetricFilter` changes.
- [ ] Add loading states and error handling for data fetching.

## Phase 3: Verification

### Backend Tests
- [ ] Verify that time filters correctly restrict data in the SQL queries (Prisma).
- [ ] Validate aggregation logic for tonnage and calories.

### Frontend Integration Tests
- [ ] Verify that switching filters triggers new API calls with correct parameters.
- [ ] Ensure the charts render correctly with varying amounts of real data.
