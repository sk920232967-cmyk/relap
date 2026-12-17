/**
 * Security Rules Verification Suite (Phase 0 TDD)
 * Validates all 12 Dirty Dozen adversarial payloads against firestore.rules invariants.
 * Run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`) when auditing rules locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: 'anonymous' | 'user' | 'spoofed_unverified_admin' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  ruleGuard: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Non-admin laptop creation',
    operation: 'create',
    path: '/laptops/lap_001',
    actor: 'user',
    payload: { brand: 'Apple', model: 'MacBook Pro 14', price: 1499 },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isAdmin() required on laptops create'
  },
  {
    id: 2,
    name: 'Unverified admin email spoof',
    operation: 'create',
    path: '/laptops/lap_002',
    actor: 'spoofed_unverified_admin',
    payload: { brand: 'Apple', model: 'MacBook Air M3', price: 999 },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isVerified() requires request.auth.token.email_verified == true'
  },
  {
    id: 3,
    name: 'Public get on draft laptop',
    operation: 'get',
    path: '/laptops/lap_draft_01',
    actor: 'anonymous',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'existing().publishStatus == "published" || isAdmin()'
  },
  {
    id: 4,
    name: 'Public unscoped list on laptops',
    operation: 'list',
    path: '/laptops',
    actor: 'anonymous',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'resource.data.publishStatus == "published" || isAdmin()'
  },
  {
    id: 5,
    name: 'Shadow field injection on laptop create',
    operation: 'create',
    path: '/laptops/lap_003',
    actor: 'admin',
    payload: { brand: 'Dell', model: 'XPS 15', ghostField: true },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'data.keys().hasOnly([...]) inside isValidLaptop()'
  },
  {
    id: 6,
    name: 'Identity spoofing on createdBy',
    operation: 'create',
    path: '/laptops/lap_004',
    actor: 'admin',
    payload: { createdBy: 'spoofed_other_uid' },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().createdBy == request.auth.uid'
  },
  {
    id: 7,
    name: 'Client timestamp forgery on createdAt',
    operation: 'create',
    path: '/laptops/lap_005',
    actor: 'admin',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'incoming().createdAt == request.time'
  },
  {
    id: 8,
    name: 'Oversized description string (>3000 chars)',
    operation: 'create',
    path: '/laptops/lap_006',
    actor: 'admin',
    payload: { description: 'A'.repeat(3500) },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'data.description.size() <= 3000'
  },
  {
    id: 9,
    name: 'Invalid images list (overflow or non-string element)',
    operation: 'create',
    path: '/laptops/lap_007',
    actor: 'admin',
    payload: { images: [12345] },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'data.images is list && data.images.size() >= 1 && data.images.size() <= 8 && data.images[0] is string'
  },
  {
    id: 10,
    name: 'Path variable ID poisoning',
    operation: 'create',
    path: '/laptops/bad..id!$',
    actor: 'admin',
    payload: { brand: 'HP', model: 'Spectre x360' },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isValidId(laptopId)'
  },
  {
    id: 11,
    name: 'Cross-user PII read on inquiries',
    operation: 'get',
    path: '/inquiries/inq_other_user',
    actor: 'user',
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'existing().senderUid == request.auth.uid || isAdmin()'
  },
  {
    id: 12,
    name: 'Privilege escalation into /admins collection',
    operation: 'create',
    path: '/admins/attacker_uid',
    actor: 'user',
    payload: { email: 'attacker@example.com', displayName: 'Attacker', role: 'admin' },
    expected: 'PERMISSION_DENIED',
    ruleGuard: 'isAdmin() required for all /admins operations'
  }
];
