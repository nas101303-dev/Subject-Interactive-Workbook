import type { Timestamp } from 'firebase/firestore';

export type AppMode = 'student' | 'lecturer';
export type Visibility = 'public' | 'draft';
export type CoverKey = 'optics' | 'geometry' | 'studio' | 'minimal';
export type UserRole = 'student' | 'lecturer';

export const PRIMARY_ADMIN_EMAIL = 'nas101303@gmail.com';

export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  CODE_MAX: 24,
  SUBJECT_TITLE_MAX: 140,
  CHAPTER_TITLE_MAX: 160,
  WORKBOOK_TITLE_MAX: 160,
  DESCRIPTION_MAX: 1000,
  TERM_MAX: 48,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 200,
  FILE_NAME_MAX: 180,
  HTML_CONTENT_MAX: 800000,
  UNIT_MIN: 1,
  UNIT_MAX: 999,
  MINUTES_MIN: 1,
  MINUTES_MAX: 600,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface LecturerGrant {
  uid: string;
  email: string;
  displayName: string;
  grantedBy: string;
  createdAt: Timestamp;
}

export interface Subject {
  id: string;
  code: string;
  title: string;
  description: string;
  term: string;
  coverKey: CoverKey;
  visibility: Visibility;
  ownerId: string;
  ownerName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Chapter {
  id: string;
  subjectId: string;
  unitNumber: number;
  title: string;
  summary: string;
  visibility: Visibility;
  ownerId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Workbook {
  id: string;
  subjectId: string;
  chapterId: string;
  title: string;
  description: string;
  fileName: string;
  estimatedMinutes: number;
  htmlContent: string;
  visibility: Visibility;
  ownerId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
