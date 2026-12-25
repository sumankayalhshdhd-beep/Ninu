/**
 * Security Rules Verification Suite (Phase 0 TDD Spec)
 * Run against Firebase Local Emulator Suite when @firebase/rules-unit-testing is installed:
 *   npx firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_CASES = [
  { name: 'Spoofed Post Author', path: 'posts/post_1', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow Field Injection on Profile', path: 'users/user_a', expected: 'PERMISSION_DENIED' },
  { name: 'PII Leak Attempt on userSecrets', path: 'userSecrets/user_a', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified Email Write', path: 'posts/post_2', expected: 'PERMISSION_DENIED' },
  { name: 'Like Counter Manipulation (+999999)', path: 'posts/post_1', expected: 'PERMISSION_DENIED' },
  { name: 'Orphan Follow Edge (no reciprocal write)', path: 'users/user_b/followers/user_a', expected: 'PERMISSION_DENIED' },
  { name: 'Eavesdrop DM Thread', path: 'conversations/user_a_user_b/messages/msg_1', expected: 'PERMISSION_DENIED' },
  { name: 'Backdated Client Timestamp', path: 'posts/post_3', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized Caption Bomb (5000 chars)', path: 'posts/post_4', expected: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning with Special Characters', path: 'posts/invalid$id!junk', expected: 'PERMISSION_DENIED' },
  { name: 'Fake Notification Actor Spoofing', path: 'users/user_b/notifications/n1', expected: 'PERMISSION_DENIED' },
  { name: 'Unauthenticated Users Directory List', path: 'users', expected: 'PERMISSION_DENIED' },
] as const;
