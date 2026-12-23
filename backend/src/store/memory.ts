import type { UserRole } from '../auth/jwt.js';

export interface UserRecord {
  userId: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isVerified: boolean;
  createdAt: string;
}

export interface PseudonymRecord {
  pseudonymId: string;
  handle: string;
  identityHash: string | null;
  sealedUserRef: string;
  type: 'throwaway' | 'persistent';
  isActive: boolean;
  createdAt: string;
}

export type ReportCategory = 'facilities' | 'assessment' | 'harassment' | 'teacher_feedback' | 'other';
export type ReportStatus = 'open' | 'in_review' | 'resolved' | 'hidden';

export interface ReportRecord {
  reportId: string;
  title: string;
  description: string;
  category: ReportCategory;
  status: ReportStatus;
  pseudonymId: string;
  isFlagged: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReportReplyRecord {
  replyId: string;
  reportId: string;
  content: string;
  pseudonymId: string;
  isFlagged: boolean;
  createdAt: string;
}

export interface AbuseFlagRecord {
  flagId: string;
  targetType: 'report' | 'report_reply';
  targetId: string;
  reporterPseudonymId: string;
  reason: string;
  createdAt: string;
}

export interface ModerationLogRecord {
  logId: string;
  actionType: 'hide' | 'dismiss' | 'escalate' | 'status_change' | 'reveal_request' | 'reveal_approve';
  targetType: 'report' | 'report_reply' | 'note' | 'pseudonym';
  targetId: string;
  actorPseudonymId: string;
  approverPseudonymId?: string;
  relatedPseudonymId?: string;
  reason: string;
  createdAt: string;
}

export const db = {
  users: new Map<string, UserRecord>(),
  pseudonyms: new Map<string, PseudonymRecord>(),
  reports: new Map<string, ReportRecord>(),
  replies: new Map<string, ReportReplyRecord>(),
  flags: [] as AbuseFlagRecord[],
  moderationLogs: [] as ModerationLogRecord[],
  otpCodes: new Map<string, { code: string; expiresAt: number; attempts: number }>(),
};

export function resetDb(): void {
  db.users.clear();
  db.pseudonyms.clear();
  db.reports.clear();
  db.replies.clear();
  db.flags = [];
  db.moderationLogs = [];
  db.otpCodes.clear();
}
