# Security Specification — VeloUCAT Studio

## Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. PII (`email`, `prayerSettings`) is isolated inside `/users/{userId}/private/{settingDocId}` and never readable by any other user.
3. All `userId` / `uid` fields in payloads must match `request.auth.uid` and obey strict `^[a-zA-Z0-9_\-]+$` ID constraints (`size() <= 128`).
4. Timestamps (`createdAt`, `updatedAt`) are validated against `request.time` via `serverTimestamp()`, and `createdAt` is immutable on updates.
5. Every write uses `keys().hasAll(...)` and `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update to block shadow/ghost fields.
6. All string fields enforce explicit `.size()` upper bounds to prevent storage exhaustion.
