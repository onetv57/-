# Security Specification & Payload-First Verification

## 1. Data Invariants
1. **Identity Isolation**: A user can only create or update `/users/{userId}/public/profile` and `/users/{userId}/private/info` when authenticated with a verified email (`request.auth.token.email_verified == true`) and `request.auth.uid == userId`.
2. **PII Separation**: Email addresses are stored exclusively in `/users/{userId}/private/info` and are strictly denied for all reads by any non-owner (`allow list: if false`).
3. **Broadcaster Prerequisite**: A channel document in `/channels/{channelId}` cannot be created unless the user is signed in, verified, sets `ownerId == request.auth.uid`, and already has a registered broadcaster profile document at `/users/{request.auth.uid}/public/profile`.
4. **Immutable Ownership & Timestamps**: `id`, `ownerId`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Public Viewer Access Without Blanket Scraping**: Viewers can only `get` or `list` channels where `isPublished == true` (or channels they own).
6. **Strict Field Allowlisting & Size Bounds**: Ghost fields, oversized strings (>maxLength), malformed hex colors, and invalid channel kinds are rejected on both create and update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Channel Creation**: Anonymous request creating `/channels/ch-bad-1` -> **REJECTED** (`isVerifiedUser()` fails).
2. **Unverified Email Spoofing**: Request with `email_verified: false` creating `/users/u1/public/profile` -> **REJECTED** (`request.auth.token.email_verified == true` fails).
3. **Missing Broadcaster Account**: Authenticated user without `/users/{uid}/public/profile` creating `/channels/ch-orphan` -> **REJECTED** (`exists(...)` fails).
4. **Owner Spoofing**: User `u1` creating `/channels/ch-spoof` with `ownerId: "u2"` -> **REJECTED** (`data.ownerId == request.auth.uid` fails).
5. **Shadow / Ghost Field Injection**: Creating channel with extra field `isAdminVerified: true` -> **REJECTED** (`keys().hasOnly(...)` fails).
6. **PII Cross-User Read**: User `u2` reading `/users/u1/private/info` -> **REJECTED** (`isOwner(userId)` fails).
7. **PII Collection Listing**: Any user listing `/users/u1/private` -> **REJECTED** (`allow list: if false`).
8. **ID Poisoning**: Document ID > 128 chars or containing `$` / `.` -> **REJECTED** (`isValidId()` fails).
9. **Client Timestamp Forgery**: Creating channel with backdated `createdAt` != `request.time` -> **REJECTED**.
10. **Cross-Owner Channel Hijack Update**: User `u2` updating channel owned by `u1` -> **REJECTED** (`existing().ownerId == request.auth.uid` fails).
11. **Owner Reassignment Update**: User `u1` updating `ownerId` to `"u2"` -> **REJECTED** (`incoming().ownerId == existing().ownerId` and `affectedKeys().hasOnly(...)` fail).
12. **Unpublished Channel Scraping**: Non-owner listing `/channels` without filtering `isPublished == true` -> **REJECTED** (`resource.data.isPublished == true` fails).
