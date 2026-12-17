# ReLap Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Default Deny**: All unmatched paths in Firestore are explicitly denied (`allow read, write: if false`).
2. **Verified Admin Gate**: Only verified administrators (`request.auth.token.email_verified == true` AND either bootstrapped admin email `ravi23111996@gmail.com` or an existing record in `/admins/{request.auth.uid}`) may create, edit, publish, archive, feature, mark sold, or delete documents in `/laptops/{laptopId}`, read/write `/admins/{adminUid}`, manage `/metadata/{docId}`, or view/update all `/inquiries/{inquiryId}`.
3. **Draft Isolation**: Non-admin users and unauthenticated storefront visitors may only `get` or `list` `/laptops/{laptopId}` documents where `resource.data.publishStatus == 'published'`. Draft listings are strictly inaccessible outside admin sessions.
4. **PII Isolation on Inquiries**: `/inquiries/{inquiryId}` contains customer email and phone PII. Only verified signed-in users may create an inquiry with `senderUid == request.auth.uid`, `status == 'new'`, and server timestamps; only the inquiry owner (`existing().senderUid == request.auth.uid`) or a verified admin may `get` or `list` them.
5. **Immutable Audit & Ownership Fields**: `createdBy`, `senderUid`, and `createdAt` can never be altered on update. All `createdAt` and `updatedAt` fields must equal `request.time`.
6. **Strict Schema & Volumetric Bounds**: Every string has an explicit `.size()` ceiling, every array has a `.size()` bound (`1..8` images) and index-0 type check, every document ID matches `^[a-zA-Z0-9_\-]+$`, and shadow fields are blocked via `hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Payload Summary | Expected Result |
|---|---------------|-------------|-----------------|-----------------|
| 1 | Non-admin laptop create | `/laptops/lap-1` | Regular verified user submits valid Laptop payload | `PERMISSION_DENIED` |
| 2 | Unverified admin email spoof | `/laptops/lap-2` | Token has `email: "ravi23111996@gmail.com"` with `email_verified: false` | `PERMISSION_DENIED` |
| 3 | Draft laptop leak (`get`) | `/laptops/draft-1` | Public visitor calls `get` on doc with `publishStatus: "draft"` | `PERMISSION_DENIED` |
| 4 | Draft laptop leak (`list`) | `/laptops` | Public visitor queries `/laptops` without `where('publishStatus', '==', 'published')` | `PERMISSION_DENIED` |
| 5 | Shadow field injection | `/laptops/lap-3` | Admin includes ghost field `isPromoted: true` on create | `PERMISSION_DENIED` |
| 6 | Identity spoofing (`createdBy`) | `/laptops/lap-4` | Admin sets `createdBy: "other-uid"` instead of `request.auth.uid` | `PERMISSION_DENIED` |
| 7 | Client timestamp forgery | `/laptops/lap-5` | Admin sends fixed client timestamp for `createdAt` instead of `request.time` | `PERMISSION_DENIED` |
| 8 | Resource exhaustion (oversized string) | `/laptops/lap-6` | Admin submits 4,000-char `description` (limit 3000) | `PERMISSION_DENIED` |
| 9 | Array overflow / non-string image | `/laptops/lap-7` | Admin sends `images: [12345]` or 9 image URLs | `PERMISSION_DENIED` |
| 10 | Document ID poisoning | `/laptops/bad..id!$` | Admin creates doc with invalid characters in `{laptopId}` | `PERMISSION_DENIED` |
| 11 | Inquiry PII cross-user read | `/inquiries/inq-1` | Authenticated non-owner reads another user's inquiry | `PERMISSION_DENIED` |
| 12 | Self-escalation to `/admins` | `/admins/attacker-uid` | Non-admin user attempts to create their own admin doc | `PERMISSION_DENIED` |
