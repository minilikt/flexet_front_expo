# Overview
Update the frontend profile logic to rely on the local SQLite database for profile updates instead of sending a `PUT /users/profile` request, since the backend does not have this endpoint.

# Project Type
WEB / MOBILE

# Success Criteria
User can successfully update their profile from the frontend edit-profile screen without getting network errors, and the data persists locally.

# Tech Stack
React Native / Expo, SQLite

# File Structure
- `kora_front_expo/lib/data/profile.ts`
- `kora_front_expo/app/edit-profile.tsx`

# Task Breakdown
1. **Task 1: Disconnect Backend PUT Endpoint**
   - **Agent**: `frontend-specialist`
   - **Dependencies**: None
   - **INPUT**: `profile.ts`
   - **OUTPUT**: Remove `api.put('/users/profile')` and just return the new data mixed with the existing profile from local storage.
   - **VERIFY**: Network requests are avoided on profile save.

# Phase X: Verification
- [ ] Test the save feature explicitly or manually through the frontend.
