# Security Specification — Es Krim Cak TU Firestore

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}/...` belongs solely to the verified Google account whose `request.auth.uid == userId` and `request.resource.data.ownerId == request.auth.uid`.
2. **Email Verification Gate**: All read/write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Shadow Fields**: Creates enforce `hasAll(...) && hasOnly(...)`; updates enforce `diff(existing()).affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`.
4. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must equal `request.time` on create/update. `ownerId` and `id` are immutable.
5. **Terminal State Locking**: Transactions start as `Selesai` and may only transition once to `Batal`. Once `status == 'Batal'`, updates are denied.
6. **Size & Array Bounding**: Every string enforces `.size()` limits; `items` array is strictly bounded (`size() >= 1 && size() <= 50`) and validates `items[0] is map`.
7. **ID Poisoning Guard**: Single-doc targets validate `isValidId(id)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).
8. **Query Enforcement**: Every `allow list` explicitly checks `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. Dirty Dozen Attack Payloads (must return `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/u1/products/PRD-01`.
2. Authenticated unverified (`email_verified: false`) create on `/users/u1/products/PRD-01`.
3. Cross-user read: user `u2` reading `/users/u1/transactions/TRX-1`.
4. Cross-user list query without matching `ownerId`.
5. Identity spoofing: user `u1` creating `/users/u1/products/PRD-01` with `ownerId: "u2"`.
6. Shadow field injection: adding `isAdmin: true` on `settings/store`.
7. Invalid ID poisoning: document ID containing spaces or 200 characters.
8. Oversized string DoS: `storeName` length > 100 or `qrisStaticPayload` > 1024.
9. Invalid category enum: `category: "MinumanKeras"` on product create.
10. Unbounded array attack: transaction with 51 items in `items`.
11. Client-spoofed timestamp: `createdAt` set to past date instead of `request.time`.
12. Terminal state bypass: updating a `Batal` transaction back to `Selesai`.
