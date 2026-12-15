import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  PRIMARY_ADMIN_EMAIL,
  SCHEMA_LIMITS,
  type Chapter,
  type CoverKey,
  type LecturerGrant,
  type Subject,
  type UserProfile,
  type Visibility,
  type Workbook,
} from '../types';
import {
  SEPARATOR_OPERATIONS_WORKBOOK_HTML,
  WELLHEAD_VALVE_WORKBOOK_HTML,
} from './sampleWorkbooks';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export async function syncSignedInUser(user: User): Promise<{
  isAdmin: boolean;
  isLecturer: boolean;
  profile: UserProfile | null;
}> {
  const email = (user.email || '').trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX);
  const displayName = (user.displayName || email || 'User')
    .trim()
    .slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const isAdmin =
    user.emailVerified && email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();

  let hasLecturerGrant = false;
  if (!isAdmin && user.emailVerified) {
    try {
      const grantSnap = await getDoc(doc(db, 'lecturers', user.uid));
      hasLecturerGrant = grantSnap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `lecturers/${user.uid}`);
    }
  }

  const isLecturer = isAdmin || hasLecturerGrant;

  const userRef = doc(db, 'users', user.uid);
  let profile: UserProfile | null = null;
  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        displayName,
        role: isAdmin ? 'lecturer' : 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const createdSnap = await getDoc(userRef);
      profile = createdSnap.exists() ? (createdSnap.data() as UserProfile) : null;
    } else {
      const existingData = existingSnap.data() as UserProfile;
      if (existingData.email !== email || existingData.displayName !== displayName) {
        await updateDoc(userRef, {
          email,
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
      profile = { ...existingData, email, displayName };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }

  return { isAdmin, isLecturer, profile };
}

export async function fetchCurriculumData(includeDrafts: boolean): Promise<{
  subjects: Subject[];
  chapters: Chapter[];
  workbooks: Workbook[];
}> {
  const subjectsPath = 'subjects';
  const chaptersPath = 'chapters';
  const workbooksPath = 'workbooks';

  let subjects: Subject[] = [];
  let chapters: Chapter[] = [];
  let workbooks: Workbook[] = [];

  try {
    const sq = includeDrafts
      ? query(collection(db, subjectsPath), limit(100))
      : query(collection(db, subjectsPath), where('visibility', '==', 'public'), limit(100));
    const sSnap = await getDocs(sq);
    subjects = sSnap.docs.map((d) => d.data() as Subject);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, subjectsPath);
  }

  try {
    const cq = includeDrafts
      ? query(collection(db, chaptersPath), limit(200))
      : query(collection(db, chaptersPath), where('visibility', '==', 'public'), limit(200));
    const cSnap = await getDocs(cq);
    chapters = cSnap.docs.map((d) => d.data() as Chapter);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chaptersPath);
  }

  try {
    const wq = includeDrafts
      ? query(collection(db, workbooksPath), limit(200))
      : query(collection(db, workbooksPath), where('visibility', '==', 'public'), limit(200));
    const wSnap = await getDocs(wq);
    workbooks = wSnap.docs.map((d) => d.data() as Workbook);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, workbooksPath);
  }

  subjects.sort((a, b) => a.code.localeCompare(b.code));
  chapters.sort((a, b) => a.unitNumber - b.unitNumber);
  workbooks.sort((a, b) => a.title.localeCompare(b.title));

  return { subjects, chapters, workbooks };
}

export async function createSubject(params: {
  code: string;
  title: string;
  description: string;
  term: string;
  coverKey: CoverKey;
  visibility: Visibility;
  user: User;
}): Promise<string> {
  const id = makeSafeId('subj');
  const code = clampStr(params.code, SCHEMA_LIMITS.CODE_MAX);
  const title = clampStr(params.title, SCHEMA_LIMITS.SUBJECT_TITLE_MAX);
  const description = clampStr(params.description, SCHEMA_LIMITS.DESCRIPTION_MAX);
  const term = clampStr(params.term, SCHEMA_LIMITS.TERM_MAX);
  const ownerName = clampStr(
    params.user.displayName || params.user.email || 'Lecturer',
    SCHEMA_LIMITS.DISPLAY_NAME_MAX
  );

  if (!code || !title) {
    throw new Error('Subject code and title are required.');
  }

  const path = `subjects/${id}`;
  try {
    await setDoc(doc(db, 'subjects', id), {
      id,
      code,
      title,
      description,
      term,
      coverKey: params.coverKey,
      visibility: params.visibility,
      ownerId: params.user.uid,
      ownerName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubject(
  subjectId: string,
  updates: {
    code: string;
    title: string;
    description: string;
    term: string;
    coverKey: CoverKey;
    visibility: Visibility;
  }
): Promise<void> {
  const path = `subjects/${subjectId}`;
  try {
    await updateDoc(doc(db, 'subjects', subjectId), {
      code: clampStr(updates.code, SCHEMA_LIMITS.CODE_MAX),
      title: clampStr(updates.title, SCHEMA_LIMITS.SUBJECT_TITLE_MAX),
      description: clampStr(updates.description, SCHEMA_LIMITS.DESCRIPTION_MAX),
      term: clampStr(updates.term, SCHEMA_LIMITS.TERM_MAX),
      coverKey: updates.coverKey,
      visibility: updates.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createChapter(params: {
  subjectId: string;
  unitNumber: number;
  title: string;
  summary: string;
  visibility: Visibility;
  user: User;
}): Promise<string> {
  const id = makeSafeId('chap');
  const title = clampStr(params.title, SCHEMA_LIMITS.CHAPTER_TITLE_MAX);
  const summary = clampStr(params.summary, SCHEMA_LIMITS.DESCRIPTION_MAX);
  const unitNumber = Math.min(
    SCHEMA_LIMITS.UNIT_MAX,
    Math.max(SCHEMA_LIMITS.UNIT_MIN, Math.round(params.unitNumber))
  );

  if (!title) {
    throw new Error('Chapter title is required.');
  }

  const path = `chapters/${id}`;
  try {
    await setDoc(doc(db, 'chapters', id), {
      id,
      subjectId: params.subjectId,
      unitNumber,
      title,
      summary,
      visibility: params.visibility,
      ownerId: params.user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChapter(
  chapterId: string,
  updates: {
    unitNumber: number;
    title: string;
    summary: string;
    visibility: Visibility;
  }
): Promise<void> {
  const path = `chapters/${chapterId}`;
  try {
    await updateDoc(doc(db, 'chapters', chapterId), {
      unitNumber: Math.min(
        SCHEMA_LIMITS.UNIT_MAX,
        Math.max(SCHEMA_LIMITS.UNIT_MIN, Math.round(updates.unitNumber))
      ),
      title: clampStr(updates.title, SCHEMA_LIMITS.CHAPTER_TITLE_MAX),
      summary: clampStr(updates.summary, SCHEMA_LIMITS.DESCRIPTION_MAX),
      visibility: updates.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createWorkbook(params: {
  subjectId: string;
  chapterId: string;
  title: string;
  description: string;
  fileName: string;
  estimatedMinutes: number;
  htmlContent: string;
  visibility: Visibility;
  user: User;
}): Promise<string> {
  const id = makeSafeId('wb');
  const title = clampStr(params.title, SCHEMA_LIMITS.WORKBOOK_TITLE_MAX);
  const description = clampStr(params.description, SCHEMA_LIMITS.DESCRIPTION_MAX);
  const fileName = clampStr(params.fileName || 'workbook.html', SCHEMA_LIMITS.FILE_NAME_MAX);
  const estimatedMinutes = Math.min(
    SCHEMA_LIMITS.MINUTES_MAX,
    Math.max(SCHEMA_LIMITS.MINUTES_MIN, Math.round(params.estimatedMinutes || 15))
  );

  if (!title || !params.htmlContent.trim()) {
    throw new Error('Workbook title and HTML content are required.');
  }
  if (params.htmlContent.length > SCHEMA_LIMITS.HTML_CONTENT_MAX) {
    throw new Error(
      `HTML workbook exceeds the ${Math.round(SCHEMA_LIMITS.HTML_CONTENT_MAX / 1000)} KB document size limit.`
    );
  }

  const path = `workbooks/${id}`;
  try {
    await setDoc(doc(db, 'workbooks', id), {
      id,
      subjectId: params.subjectId,
      chapterId: params.chapterId,
      title,
      description,
      fileName,
      estimatedMinutes,
      htmlContent: params.htmlContent,
      visibility: params.visibility,
      ownerId: params.user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkbook(
  workbookId: string,
  updates: {
    title: string;
    description: string;
    fileName: string;
    estimatedMinutes: number;
    htmlContent: string;
    visibility: Visibility;
  }
): Promise<void> {
  if (updates.htmlContent.length > SCHEMA_LIMITS.HTML_CONTENT_MAX) {
    throw new Error(
      `HTML workbook exceeds the ${Math.round(SCHEMA_LIMITS.HTML_CONTENT_MAX / 1000)} KB document size limit.`
    );
  }

  const path = `workbooks/${workbookId}`;
  try {
    await updateDoc(doc(db, 'workbooks', workbookId), {
      title: clampStr(updates.title, SCHEMA_LIMITS.WORKBOOK_TITLE_MAX),
      description: clampStr(updates.description, SCHEMA_LIMITS.DESCRIPTION_MAX),
      fileName: clampStr(updates.fileName, SCHEMA_LIMITS.FILE_NAME_MAX),
      estimatedMinutes: Math.min(
        SCHEMA_LIMITS.MINUTES_MAX,
        Math.max(SCHEMA_LIMITS.MINUTES_MIN, Math.round(updates.estimatedMinutes || 15))
      ),
      htmlContent: updates.htmlContent,
      visibility: updates.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkbook(workbookId: string): Promise<void> {
  const path = `workbooks/${workbookId}`;
  try {
    await deleteDoc(doc(db, 'workbooks', workbookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteChapterCascade(chapterId: string): Promise<void> {
  try {
    const wbSnap = await getDocs(
      query(collection(db, 'workbooks'), where('chapterId', '==', chapterId), limit(400))
    );
    const batch = writeBatch(db);
    wbSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'chapters', chapterId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `chapters/${chapterId}`);
  }
}

export async function deleteSubjectCascade(subjectId: string): Promise<void> {
  try {
    const [chapSnap, wbSnap] = await Promise.all([
      getDocs(query(collection(db, 'chapters'), where('subjectId', '==', subjectId), limit(200))),
      getDocs(query(collection(db, 'workbooks'), where('subjectId', '==', subjectId), limit(200))),
    ]);

    const refs = [
      ...wbSnap.docs.map((d) => d.ref),
      ...chapSnap.docs.map((d) => d.ref),
      doc(db, 'subjects', subjectId),
    ];

    // Commit in chunks of 400 to stay safely within Firestore batch limits
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db);
      refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subjects/${subjectId}`);
  }
}

export async function fetchStaffDirectory(): Promise<{
  users: UserProfile[];
  lecturers: LecturerGrant[];
}> {
  try {
    const [usersSnap, lecturersSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'lecturers'), limit(100))),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfile),
      lecturers: lecturersSnap.docs.map((d) => d.data() as LecturerGrant),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function grantLecturerAccess(
  targetUser: UserProfile,
  adminUid: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'lecturers', targetUser.uid), {
      uid: targetUser.uid,
      email: clampStr(targetUser.email, SCHEMA_LIMITS.EMAIL_MAX),
      displayName: clampStr(targetUser.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      grantedBy: adminUid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', targetUser.uid), {
      role: 'lecturer',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `lecturers/${targetUser.uid}`);
  }
}

export async function revokeLecturerAccess(targetUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'lecturers', targetUid));
    batch.update(doc(db, 'users', targetUid), {
      role: 'student',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `lecturers/${targetUid}`);
  }
}

export async function seedSampleCurriculum(user: User): Promise<void> {
  const ownerName = clampStr(
    user.displayName || user.email || 'Head Lecturer',
    SCHEMA_LIMITS.DISPLAY_NAME_MAX
  );

  const wellheadId = makeSafeId('subj');
  const separatorId = makeSafeId('subj');
  const wellChap1 = makeSafeId('chap');
  const wellChap2 = makeSafeId('chap');
  const sepChap1 = makeSafeId('chap');
  const wb1 = makeSafeId('wb');
  const wb2 = makeSafeId('wb');

  try {
    // Subjects first (required for chapter parent existence rules)
    const subjBatch = writeBatch(db);
    subjBatch.set(doc(db, 'subjects', wellheadId), {
      id: wellheadId,
      code: 'PET 2013',
      title: 'Onshore Wellhead & Christmas Tree Operations',
      description:
        'Hands-on vocational training covering surface wellhead assemblies, master/wing valve sequencing, choke control, and safe well shut-in procedures.',
      term: 'Session 2026',
      coverKey: 'optics',
      visibility: 'public',
      ownerId: user.uid,
      ownerName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    subjBatch.set(doc(db, 'subjects', separatorId), {
      id: separatorId,
      code: 'PET 2043',
      title: 'Onshore Surface Production & Separation Systems',
      description:
        'Practical operation of three-phase onshore separators, liquid interface level control, gas blowby prevention, and gathering manifold instrumentation.',
      term: 'Session 2026',
      coverKey: 'geometry',
      visibility: 'public',
      ownerId: user.uid,
      ownerName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await subjBatch.commit();

    // Chapters second (required for workbook parent existence rules)
    const chapBatch = writeBatch(db);
    chapBatch.set(doc(db, 'chapters', wellChap1), {
      id: wellChap1,
      subjectId: wellheadId,
      unitNumber: 1,
      title: 'Christmas Tree Valves & Choke Manifold Control',
      summary: 'Lower/upper master valves, wing valves, swab cap isolation, and adjustable choke pressure drop.',
      visibility: 'public',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    chapBatch.set(doc(db, 'chapters', wellChap2), {
      id: wellChap2,
      subjectId: wellheadId,
      unitNumber: 2,
      title: 'Onshore Wellhead Pressure Testing & Integrity',
      summary: 'Tubing head pressure monitoring, annular bleed-off checks, and routine shut-in verification.',
      visibility: 'public',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    chapBatch.set(doc(db, 'chapters', sepChap1), {
      id: sepChap1,
      subjectId: separatorId,
      unitNumber: 1,
      title: 'Three-Phase Separator Level & Interface Control',
      summary: 'Balancing oil weir overflow, produced water dump valves, and gas pressure control valves.',
      visibility: 'public',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await chapBatch.commit();

    // Workbooks third
    const wbBatch = writeBatch(db);
    wbBatch.set(doc(db, 'workbooks', wb1), {
      id: wb1,
      subjectId: wellheadId,
      chapterId: wellChap1,
      title: 'Onshore Christmas Tree & Choke Simulator',
      description:
        'Operate master, wing, and swab valves, adjust the choke percentage, and verify safe well shut-in sequencing.',
      fileName: 'onshore-wellhead-choke-lab.html',
      estimatedMinutes: 20,
      htmlContent: WELLHEAD_VALVE_WORKBOOK_HTML,
      visibility: 'public',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    wbBatch.set(doc(db, 'workbooks', wb2), {
      id: wb2,
      subjectId: separatorId,
      chapterId: sepChap1,
      title: 'Three-Phase Separator Interface Control Lab',
      description:
        'Adjust well fluid inflow and water cut while tuning oil and water LCV openings to prevent carryover or blowby.',
      fileName: 'three-phase-separator-lab.html',
      estimatedMinutes: 20,
      htmlContent: SEPARATOR_OPERATIONS_WORKBOOK_HTML,
      visibility: 'public',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await wbBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'subjects');
  }
}
