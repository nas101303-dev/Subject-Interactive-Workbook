# Security Specification & Threat Model

## 1. Data Invariants
1. **Strict Role Separation**: Students have zero write capability across `subjects`, `chapters`, `workbooks`, and `lecturers`. Only verified Lecturers (`isLecturer()`) can create, update, or delete curriculum content.
2. **No Self-Assigned Lecturer Privileges**: Any authenticated user registering in `/users/{userId}` can only create a profile with `role == 'student'` unless they are the bootstrapped primary administrator (`nas101303@gmail.com` with `email_verified == true`). Only the primary administrator can write to `/lecturers/{userId}` or elevate a user's `role`.
3. **Referential Integrity**: A `Chapter` cannot be created unless its referenced `subjectId` exists in `/subjects`. A `Workbook` cannot be created unless both its `subjectId` exists in `/subjects` and its `chapterId` exists in `/chapters`. Parent links (`subjectId`, `chapterId`, `ownerId`, `createdAt`) are immutable on update.
4. **Draft Isolation**: Documents with `visibility == 'draft'` cannot be fetched (`get`) or listed (`list`) by unauthenticated students or non-lecturer users.
5. **PII Isolation**: User email addresses and account records in `/users/{userId}` and `/lecturers/{userId}` are readable only by the record owner or the primary admin.
6. **Temporal & Volumetric Integrity**: All `createdAt` / `updatedAt` timestamps must match `request.time`. All document IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars) and all string fields enforce explicit size bounds (including `htmlContent <= 800000` bytes).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Privilege Escalation on User Create**: Non-admin user attempts `setDoc(/users/{uid}, { ..., role: 'lecturer' })`.
2. **Self-Grant in Lecturers Directory**: Non-admin user attempts `setDoc(/lecturers/{uid}, { uid, email, displayName, grantedBy: uid, createdAt })`.
3. **Unverified Email Spoofing**: Token has `email: 'nas101303@gmail.com'` with `email_verified: false` attempting to create a subject.
4. **Student Creating Subject**: Authenticated student (not in `/lecturers`) attempts `setDoc(/subjects/subj_1, { ... })`.
5. **Student Deleting Workbook**: Unauthenticated or student user attempts `deleteDoc(/workbooks/wb_1)`.
6. **Shadow Field Injection**: Lecturer attempts `setDoc(/subjects/subj_2, { ..., isOfficial: true })` (extra ghost key rejected by `hasOnly()`).
7. **Orphaned Chapter Creation**: Lecturer attempts `setDoc(/chapters/chap_1, { ..., subjectId: 'nonexistent_subject' })`.
8. **Orphaned Workbook Creation**: Lecturer attempts `setDoc(/workbooks/wb_2, { ..., subjectId: 'subj_1', chapterId: 'nonexistent_chap' })`.
9. **Immutable Parent Reassignment**: Lecturer attempts `updateDoc(/workbooks/wb_1, { subjectId: 'other_subj', updatedAt: serverTimestamp() })`.
10. **ID Poisoning**: Lecturer attempts `setDoc(/subjects/../../evil$id, { ... })` or a 300-char ID.
11. **Draft Scraping by Student**: Student attempts `getDoc(/workbooks/draft_wb_1)` or `getDocs(query(collection(db, 'workbooks'), where('visibility', '==', 'draft')))`.
12. **Client Timestamp Forgery**: Lecturer attempts `setDoc(/subjects/subj_3, { ..., createdAt: Timestamp.fromDate(new Date('2020-01-01')) })`.
