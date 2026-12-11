# FindIQ Security Specification

## 1. Data Invariants
1. **PII Isolation**: Raw contact emails, phone numbers, and secret verification answers never appear in `/items/{itemId}`. They are strictly stored in `/items/{itemId}/private/{docId}` and readable only by the item reporter or a verified administrator.
2. **Ownership & Identity Integrity**: Every `/items/{itemId}`, `/claims/{claimId}`, and `/users/{userId}` creation requires `request.auth != null`, `request.auth.token.email_verified == true`, and exact UID binding (`reporterUid == request.auth.uid`, `claimantUid == request.auth.uid`, `uid == request.auth.uid`).
3. **Privilege Escalation Prevention**: Users cannot assign themselves `"admin"` role in `/users/{userId}` or write to `/admins/{userId}` unless they are already verified admins.
4. **Immutable Audit Fields**: `id`, `reporterUid`, `createdAt`, and `isDemo` are immutable after document creation. Timestamps must equal `request.time`.
5. **Terminal State Locking**: Once an item reaches `recovered` or `archived` status, or a claim reaches `recovered` / `rejected`, non-admin updates are blocked.
6. **Master Gate & Existence Checks**: `/items/{itemId}/private/{docId}` verifies the parent item exists and belongs to `request.auth.uid`.

## 2. Adversarial "Dirty Dozen" Payloads
1. **Shadow Field Injection on User Create**: `{ uid, displayName, email, role: "admin", preferredLang: "en", createdAt, updatedAt }` -> Rejected (`role` must be `"member"` for non-admins).
2. **Spoofed Unverified Admin Email**: `request.auth.token.email == "santhosh2301sa@gmail.com"` with `email_verified: false` -> Rejected (`email_verified == true` required).
3. **PII Blanket Read on Users**: Non-owner authenticated `get(/users/otherUid)` -> Rejected (`isOwner || isAdmin`).
4. **PII Read on Item Private Subcollection**: Non-owner `get(/items/item1/private/contact)` -> Rejected.
5. **Identity Spoofing on Item Create**: `reporterUid: "someone-else"` -> Rejected (`reporterUid == request.auth.uid`).
6. **Resource Poisoning via Oversized ID**: `itemId` length > 128 or invalid chars (`../admin`) -> Rejected (`isValidId`).
7. **Shadow Update on Item**: Updating `isDemo: true` or `visibility: "private"` -> Rejected (`affectedKeys().hasOnly(...)`).
8. **Timestamp Forgery**: Client-supplied `createdAt` not equal to `request.time` -> Rejected.
9. **Post-Recovery Tampering**: Non-admin updating an item whose `status == "recovered"` -> Rejected.
10. **Claim Impersonation**: Creating a claim with `claimantUid != request.auth.uid` -> Rejected.
11. **Unauthorized Notification Snooping**: `list(/notifications)` without `recipientUid == request.auth.uid` -> Rejected.
12. **Orphaned Private Details Write**: Writing `/items/nonexistent/private/contact` -> Rejected (`exists()` parent gate).
