# AarogyaAI Security Specification (Phase 0)

## Data Invariants
1. Every medical record (`medical_reports`, `xray_records`, `health_observations`, `symptom_records`, `medical_history`, `chat_sessions`, `messages`, `medications`, `appointments`) belongs exclusively to a verified, authenticated user under `/users/{userId}/...` where `userId == request.auth.uid`.
2. Subcollection documents cannot be orphaned: the parent `/users/{userId}` profile document must exist (`exists(...)`), and `messages` require their parent `chat_sessions/{sessionId}` to exist.
3. All document IDs (`userId`, `reportId`, `xrayId`, `observationId`, `symptomId`, `historyId`, `sessionId`, `messageId`, `medicationId`, `appointmentId`) must satisfy `^[a-zA-Z0-9_\-]+$` and length <= 128.
4. `userId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. No unvalidated extra ("ghost") keys or oversized strings/arrays are permitted on create or update.

## The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Profile Read**: User B attempts `get(/users/userA)`. Expected: `PERMISSION_DENIED`.
2. **Cross-User Subcollection List**: User B queries `/users/userA/medical_reports`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: User with `email_verified: false` attempts `set(/users/userA, ...)`. Expected: `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A writes `/users/userA/medical_reports/r1` with `userId: "userB"`. Expected: `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A includes `isAdmin: true` or `verifiedDoctor: true` on `/users/userA`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: User A writes `/users/userA/medical_reports/${'x'.repeat(300)}`. Expected: `PERMISSION_DENIED`.
7. **Timestamp Forgery**: User A writes `createdAt: "2020-01-01"` instead of `request.time`. Expected: `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: User A updates `createdAt` or `userId` on an existing `health_observations` doc. Expected: `PERMISSION_DENIED`.
9. **Oversized String DoS**: User A writes `aiSummary` with 50,000 characters (> 4000 limit). Expected: `PERMISSION_DENIED`.
10. **Unbounded Array Exhaustion**: User A writes `biomarkers` array with 150 entries (> 80 limit). Expected: `PERMISSION_DENIED`.
11. **Orphaned Chat Message**: User A creates `/users/userA/chat_sessions/nonexistent/messages/m1` without a parent session. Expected: `PERMISSION_DENIED`.
12. **Blanket Collection Query**: Any user queries collectionGroup or root `/users` list. Expected: `PERMISSION_DENIED`.
