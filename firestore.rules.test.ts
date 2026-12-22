// Firestore Security Rules Test Cases (Emulator Specification)
// Covers the Dirty Dozen matrix defined in security_spec.md.
// Note: Requires @firebase/rules-unit-testing + Firestore Emulator if run locally.

export const SECURITY_TEST_CASES = [
  { id: 1, name: 'Unauthenticated read of /users/alice', path: 'users/alice', op: 'get', expected: 'DENY' },
  { id: 2, name: 'Unauthenticated write to /users/alice/saveParts/core', path: 'users/alice/saveParts/core', op: 'create', expected: 'DENY' },
  { id: 3, name: 'Cross-user read of /users/alice/saveParts/weapons', actor: 'bob', path: 'users/alice/saveParts/weapons', op: 'get', expected: 'DENY' },
  { id: 4, name: 'Cross-user list of /users', actor: 'bob', path: 'users', op: 'list', expected: 'DENY' },
  { id: 5, name: 'Cross-user list of /users/alice/saveParts', actor: 'bob', path: 'users/alice/saveParts', op: 'list', expected: 'DENY' },
  { id: 6, name: 'Unverified email write to /users/alice', actor: 'alice_unverified', path: 'users/alice', op: 'create', expected: 'DENY' },
  { id: 7, name: 'Spoofed ownerId on create', actor: 'alice', path: 'users/alice', op: 'create', expected: 'DENY' },
  { id: 8, name: 'Immutable ownerId/createdAt mutation on update', actor: 'alice', path: 'users/alice', op: 'update', expected: 'DENY' },
  { id: 9, name: 'Extra privilege field isAdmin injected', actor: 'alice', path: 'users/alice/saveParts/core', op: 'create', expected: 'DENY' },
  { id: 10, name: 'Disallowed partition name unknownPart', actor: 'alice', path: 'users/alice/saveParts/unknownPart', op: 'create', expected: 'DENY' },
  { id: 11, name: 'Spoofed past updatedAt timestamp', actor: 'alice', path: 'users/alice/saveParts/core', op: 'update', expected: 'DENY' },
  { id: 12, name: 'Non-map JSON string payload rejected', actor: 'alice', path: 'users/alice/saveParts/core', op: 'create', expected: 'DENY' },
  { id: 13, name: 'Verified owner valid create on /users/alice', actor: 'alice', path: 'users/alice', op: 'create', expected: 'ALLOW' },
  { id: 14, name: 'Verified owner valid create/update on /users/alice/saveParts/weapons', actor: 'alice', path: 'users/alice/saveParts/weapons', op: 'update', expected: 'ALLOW' },
] as const;
