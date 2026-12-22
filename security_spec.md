# Security Spec — DORAGON HUNTER CHRONICLES (Firestore Split-Save)

## 1. Purpose & Access Model
- Offload heavy per-player `HunterState` data into owner-only partitioned Firestore documents (`/users/{userId}/saveParts/{partId}`) so writes and reads only touch partitions that actually changed.
- Authentication: **Google Sign-In only** (`request.auth.token.email_verified == true` required for writes).
- Default-deny catch-all at the root of `firestore.rules`.

## 2. Data Invariants
### `/users/{userId}` (`UserProfile`)
- Path ID `userId` matches `^[a-zA-Z0-9_-]{1,128}$` and equals `request.auth.uid`.
- Required exact keys: `ownerId`, `hunterName`, `level`, `hr`, `version`, `createdAt`, `updatedAt`.
- `ownerId` == `request.auth.uid` (immutable on update).
- `hunterName`: string, length 1..40.
- `level`: int, 1..9999.
- `hr`: int, 1..9999.
- `version`: int, 1..1000.
- `createdAt`: timestamp == `request.time` on create (immutable on update).
- `updatedAt`: timestamp == `request.time` on create and update.
- `list` denied to prevent user enumeration.

### `/users/{userId}/saveParts/{partId}` (`SavePart`)
- `partId` restricted to exact partition allow-list: `core`, `weapons`, `armors`, `skills`, `monsters`, `inventory`, `cooking`.
- Required exact keys: `ownerId`, `partId`, `hash`, `itemCount`, `payload`, `createdAt`, `updatedAt`.
- `ownerId` == `request.auth.uid` (immutable on update).
- `partId` == `{partId}` (immutable on update).
- `hash`: string, length 1..128.
- `itemCount`: int, 0..20000.
- `payload`: map (native Firestore Map, `payload.size() <= 50`).
- `createdAt`: timestamp == `request.time` on create (immutable on update).
- `updatedAt`: timestamp == `request.time` on create and update.
- `list` requires `isOwner(userId)` AND `resource.data.ownerId == request.auth.uid`.
- No cross-user read, list, create, update, or delete permitted.

### `/test/connection`
- Read-only `get` for signed-in users to distinguish offline vs online state; `list` and all writes denied.

## 3. Dirty Dozen Attack Matrix
1. Unauthenticated read of `/users/alice` → DENY.
2. Unauthenticated write to `/users/alice/saveParts/core` → DENY.
3. Bob reads Alice's `/users/alice` or `/users/alice/saveParts/weapons` → DENY.
4. Bob lists `/users` collection → DENY.
5. Bob lists Alice's `/users/alice/saveParts` → DENY.
6. Alice writes `/users/alice` with unverified email (`email_verified: false`) → DENY.
7. Alice creates `/users/alice` with spoofed `ownerId: "bob"` → DENY.
8. Alice updates `/users/alice` attempting to mutate `ownerId` or `createdAt` → DENY.
9. Alice writes unexpected field `isAdmin: true` to `/users/alice` or `saveParts/core` → DENY.
10. Alice writes invalid `partId` such as `/users/alice/saveParts/../../evil` or `unknownPart` → DENY.
11. Alice writes forged past `updatedAt` timestamp instead of `request.time` → DENY.
12. Alice writes oversized `hunterName` (500 chars), negative `itemCount`, or non-map `payload` string (JSON blob) → DENY.
