# NINU Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & PII Separation**: Public profiles in `/users/{userId}` contain zero PII (no email, phone, or address). Private preferences and email live exclusively in `/userSecrets/{userId}`, readable and writable only by `request.auth.uid == userId`.
2. **Verified Authors**: Every create and write requires `request.auth != null && request.auth.token.email_verified == true`, and any author/sender/actor UID must strictly match `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid`, `authorUid`, `senderId`, `createdAt`, and `participantIds` cannot change after creation. Server time (`request.time`) is required for `createdAt` and `updatedAt`.
4. **Atomic Graph Sync**: Follow edges (`/users/{target}/followers/{actor}` and `/users/{actor}/following/{target}`) must be created and deleted together in a single batch (`existsAfter` / `!existsAfter`). Counter increments on `/users/{target}.followersCount` and `/posts/{postId}.{likesCount,commentsCount,sharesCount}` are strictly bounded to delta `+1` or `-1` via named action branches.
5. **Strict Participant Gate**: Direct messages in `/conversations/{conversationId}` and its `/messages` subcollection are readable and writable only by UIDs listed inside `participantIds` (bounded to exactly 2 unique UIDs).
6. **Bounded Strings & Strict Keys**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, and explicit `.size()` limits on every string field to block resource exhaustion and shadow fields.
7. **ID Poisoning Defense**: Single-document operations validate path IDs with `isValidId(id)` matching `^[a-zA-Z0-9_\-]+$` and bounded length.

## 2. The "Dirty Dozen" Attack Payloads
1. **Spoofed Post Author**: User A creates `/posts/post_1` with `authorUid: "user_b"`. -> `PERMISSION_DENIED`
2. **Shadow Field Injection on Profile**: User A updates `/users/user_a` adding `isVerified: true`. -> `PERMISSION_DENIED`
3. **PII Leak Attempt**: User B reads `/userSecrets/user_a`. -> `PERMISSION_DENIED`
4. **Unverified Email Write**: Token with `email_verified: false` creates `/posts/post_2`. -> `PERMISSION_DENIED`
5. **Like Counter Manipulation**: User A updates `/posts/post_1` setting `likesCount: 999999`. -> `PERMISSION_DENIED`
6. **Orphan Follow Edge**: User A creates `/users/user_b/followers/user_a` without matching `/users/user_a/following/user_b` in the same batch. -> `PERMISSION_DENIED`
7. **Eavesdrop DM Thread**: User C reads `/conversations/user_a_user_b/messages/msg_1`. -> `PERMISSION_DENIED`
8. **Backdated Timestamp**: User A creates `/posts/post_3` with client timestamp `2020-01-01T00:00:00Z`. -> `PERMISSION_DENIED`
9. **Oversized Caption Bomb**: User A creates `/posts/post_4` with a 5000-character caption (limit 1200). -> `PERMISSION_DENIED`
10. **ID Poisoning**: User A creates `/posts/invalid$id!with/junk`. -> `PERMISSION_DENIED`
11. **Fake Notification Spoofing**: User A creates `/users/user_b/notifications/n1` with `actorUid: "user_c"`. -> `PERMISSION_DENIED`
12. **Blanket User Directory Scrape Bypass**: Unauthenticated client lists `/users`. -> `PERMISSION_DENIED`

## 3. Red Team Audit Notes
- Verified every `allow update` begins with `isValid[Entity](incoming())`.
- Verified `allow read` / `allow delete` never reference `incoming()` or `request.resource`.
- Verified every `allow list` explicitly evaluates `resource.data` against `request.auth.uid`, bound parent wildcard, or public visibility flag.
- Verified `isValidId` is applied on single-doc operations only (not on `list`).
- Verified `DRAFT_firestore.rules` will be linted with `@firebase/eslint-plugin-security-rules` until zero errors remain before promoting to `firestore.rules`.
