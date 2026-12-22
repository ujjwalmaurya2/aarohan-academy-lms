import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Announcement,
  Batch,
  Chapter,
  InquirySubmission,
  InstitutionSettings,
  LiveClass,
  LmsDatabaseState,
  PracticeSet,
  Question,
  StudyMaterial,
  Subject,
  TestAttempt,
  UserProfile,
} from '../types/lms';
import { loadDemoDatabase, resetDemoDatabase, saveDemoDatabase } from '../data/lmsStore';
import { evaluatePracticeAttempt, type SubmittedResponseMap } from '../lib/scoring';
import { generateId, getInitials } from '../lib/utils';

export interface AccessCheck {
  allowed: boolean;
  reason?: string;
}

interface DataContextValue {
  db: LmsDatabaseState;
  isDemoMode: boolean;
  // Reset
  resetDemo: () => void;
  // Batch-isolated selectors
  getEnrolledBatchIds: (userId: string) => string[];
  getAccessibleBatchesForUser: (user: UserProfile | null) => Batch[];
  getFacultyAssignedBatchSubjectPairs: (facultyId: string) => Array<{ batchId: string; subjectId: string }>;
  canUserAccessBatch: (user: UserProfile | null, batchId: string) => boolean;
  canUserManageBatchSubject: (user: UserProfile | null, batchId: string, subjectId?: string) => boolean;
  getVisibleChapters: (user: UserProfile | null, batchId?: string, subjectId?: string) => Chapter[];
  getVisibleLiveClasses: (user: UserProfile | null, batchId?: string) => LiveClass[];
  getVisibleMaterials: (user: UserProfile | null, batchId?: string) => StudyMaterial[];
  getVisiblePracticeSets: (user: UserProfile | null, batchId?: string) => PracticeSet[];
  getVisibleAnnouncements: (user: UserProfile | null) => Announcement[];
  checkLiveClassAccess: (user: UserProfile | null, classId: string) => AccessCheck & { item?: LiveClass };
  checkPracticeSetAccess: (user: UserProfile | null, setId: string) => AccessCheck & { item?: PracticeSet };
  checkMaterialAccess: (user: UserProfile | null, materialId: string) => AccessCheck & { item?: StudyMaterial };
  // Mutations
  updateSettings: (patch: Partial<InstitutionSettings>, actor: UserProfile) => void;
  registerStudentAccount: (input: { fullName: string; email: string; password: string; batchId: string }) => {
    ok: boolean;
    user?: UserProfile;
    error?: string;
  };
  createBatch: (batch: Omit<Batch, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => Batch;
  updateBatch: (id: string, patch: Partial<Batch>, actor: UserProfile) => void;
  toggleBatchArchive: (id: string, actor: UserProfile) => void;
  enrollStudent: (batchId: string, studentId: string, actor: UserProfile) => void;
  unenrollStudent: (batchId: string, studentId: string, actor: UserProfile) => void;
  createStudent: (input: { fullName: string; email: string; phone?: string; batchId?: string }, actor: UserProfile) => UserProfile;
  createFaculty: (input: { fullName: string; email: string; phone?: string; specialization: string; bio?: string }, actor: UserProfile) => UserProfile;
  assignFaculty: (facultyId: string, batchId: string, subjectId: string, actor: UserProfile) => void;
  removeFacultyAssignment: (id: string, actor: UserProfile) => void;
  createSubject: (subject: Omit<Subject, 'id'>, actor: UserProfile) => Subject;
  updateSubject: (id: string, patch: Partial<Subject>, actor: UserProfile) => void;
  assignSubjectToBatch: (batchId: string, subjectId: string, facultyId: string | undefined, actor: UserProfile) => void;
  removeSubjectFromBatch: (batchId: string, subjectId: string, actor: UserProfile) => void;
  createChapter: (chapter: Omit<Chapter, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => Chapter;
  updateChapter: (id: string, patch: Partial<Chapter>, actor: UserProfile) => void;
  deleteChapter: (id: string, actor: UserProfile) => void;
  createLiveClass: (input: Omit<LiveClass, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => LiveClass;
  updateLiveClass: (id: string, patch: Partial<LiveClass>, actor: UserProfile) => void;
  deleteLiveClass: (id: string, actor: UserProfile) => void;
  createMaterial: (input: Omit<StudyMaterial, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => StudyMaterial;
  updateMaterial: (id: string, patch: Partial<StudyMaterial>, actor: UserProfile) => void;
  deleteMaterial: (id: string, actor: UserProfile) => void;
  createQuestion: (input: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => Question;
  bulkAddQuestions: (items: Array<Omit<Question, 'id' | 'createdAt' | 'updatedAt'>>, actor: UserProfile) => number;
  updateQuestion: (id: string, patch: Partial<Question>, actor: UserProfile) => void;
  deleteQuestion: (id: string, actor: UserProfile) => void;
  createPracticeSet: (input: Omit<PracticeSet, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => PracticeSet;
  updatePracticeSet: (id: string, patch: Partial<PracticeSet>, actor: UserProfile) => void;
  deletePracticeSet: (id: string, actor: UserProfile) => void;
  submitPracticeAttempt: (params: {
    practiceSetId: string;
    studentId: string;
    responses: SubmittedResponseMap;
    startedAt: string;
    durationSeconds: number;
    autoSubmitted?: boolean;
  }) => TestAttempt | null;
  createAnnouncement: (input: Omit<Announcement, 'id' | 'createdAt' | 'readByUserIds'>, actor: UserProfile) => Announcement;
  deleteAnnouncement: (id: string, actor: UserProfile) => void;
  markAnnouncementRead: (announcementId: string, userId: string) => void;
  markAllAnnouncementsRead: (userId: string) => void;
  toggleResourceProgress: (
    userId: string,
    resourceType: 'live_class' | 'material' | 'chapter',
    resourceId: string,
    patch: { completed?: boolean; bookmarked?: boolean; personalNotes?: string }
  ) => void;
  submitInquiry: (input: Omit<InquirySubmission, 'id' | 'createdAt'>) => InquirySubmission;
}

const DataContext = createContext<DataContextValue | null>(null);

function appendAudit(
  state: LmsDatabaseState,
  actor: UserProfile,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
): LmsDatabaseState['auditLogs'] {
  return [
    {
      id: generateId('log'),
      actorId: actor.id,
      actorName: actor.fullName,
      action,
      entityType,
      entityId,
      summary,
      createdAt: new Date().toISOString(),
    },
    ...state.auditLogs.slice(0, 49),
  ];
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<LmsDatabaseState>(() => loadDemoDatabase());

  useEffect(() => {
    saveDemoDatabase(db);
  }, [db]);

  const resetDemo = useCallback(() => {
    setDb(resetDemoDatabase());
  }, []);

  const getEnrolledBatchIds = useCallback(
    (userId: string) =>
      db.enrollments
        .filter((e) => e.studentId === userId && e.status === 'active')
        .map((e) => e.batchId),
    [db.enrollments]
  );

  const getFacultyAssignedBatchSubjectPairs = useCallback(
    (facultyId: string) =>
      db.facultyAssignments
        .filter((fa) => fa.facultyId === facultyId)
        .map((fa) => ({ batchId: fa.batchId, subjectId: fa.subjectId })),
    [db.facultyAssignments]
  );

  const canUserAccessBatch = useCallback(
    (user: UserProfile | null, batchId: string) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      if (user.role === 'faculty') {
        return db.facultyAssignments.some((fa) => fa.facultyId === user.id && fa.batchId === batchId);
      }
      return db.enrollments.some(
        (e) => e.studentId === user.id && e.batchId === batchId && e.status === 'active'
      );
    },
    [db.enrollments, db.facultyAssignments]
  );

  const canUserManageBatchSubject = useCallback(
    (user: UserProfile | null, batchId: string, subjectId?: string) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      if (user.role === 'faculty') {
        return db.facultyAssignments.some(
          (fa) =>
            fa.facultyId === user.id &&
            fa.batchId === batchId &&
            (subjectId ? fa.subjectId === subjectId : true)
        );
      }
      return false;
    },
    [db.facultyAssignments]
  );

  const getAccessibleBatchesForUser = useCallback(
    (user: UserProfile | null) => {
      if (!user) return [];
      if (user.role === 'super_admin') return db.batches.filter((b) => !b.isArchived);
      if (user.role === 'faculty') {
        const ids = new Set(db.facultyAssignments.filter((fa) => fa.facultyId === user.id).map((fa) => fa.batchId));
        return db.batches.filter((b) => ids.has(b.id) && !b.isArchived);
      }
      const enrolledIds = new Set(getEnrolledBatchIds(user.id));
      return db.batches.filter((b) => enrolledIds.has(b.id) && !b.isArchived);
    },
    [db.batches, db.facultyAssignments, getEnrolledBatchIds]
  );

  const getVisibleChapters = useCallback(
    (user: UserProfile | null, batchId?: string, subjectId?: string) => {
      if (!user) return [];
      return db.chapters
        .filter((ch) => {
          if (batchId && ch.batchId !== batchId) return false;
          if (subjectId && ch.subjectId !== subjectId) return false;
          if (user.role === 'super_admin') return true;
          if (user.role === 'faculty') {
            return canUserManageBatchSubject(user, ch.batchId, ch.subjectId);
          }
          return !ch.isArchived && ch.isPublished && canUserAccessBatch(user, ch.batchId);
        })
        .sort((a, b) => a.displayOrder - b.displayOrder);
    },
    [db.chapters, canUserAccessBatch, canUserManageBatchSubject]
  );

  const getVisibleLiveClasses = useCallback(
    (user: UserProfile | null, batchId?: string) => {
      if (!user) return [];
      return db.liveClasses.filter((cls) => {
        if (batchId && cls.batchId !== batchId) return false;
        if (user.role === 'super_admin') return true;
        if (user.role === 'faculty') {
          return canUserManageBatchSubject(user, cls.batchId, cls.subjectId);
        }
        return cls.isPublished && cls.adminStatus !== 'draft' && canUserAccessBatch(user, cls.batchId);
      });
    },
    [db.liveClasses, canUserAccessBatch, canUserManageBatchSubject]
  );

  const getVisibleMaterials = useCallback(
    (user: UserProfile | null, batchId?: string) => {
      if (!user) return [];
      return db.materials.filter((mat) => {
        if (batchId && mat.batchId !== batchId) return false;
        if (user.role === 'super_admin') return true;
        if (user.role === 'faculty') {
          return canUserManageBatchSubject(user, mat.batchId, mat.subjectId);
        }
        return mat.isPublished && canUserAccessBatch(user, mat.batchId);
      });
    },
    [db.materials, canUserAccessBatch, canUserManageBatchSubject]
  );

  const getVisiblePracticeSets = useCallback(
    (user: UserProfile | null, batchId?: string) => {
      if (!user) return [];
      return db.practiceSets.filter((set) => {
        if (batchId && set.batchId !== batchId) return false;
        if (user.role === 'super_admin') return true;
        if (user.role === 'faculty') {
          return canUserManageBatchSubject(user, set.batchId, set.subjectId);
        }
        return set.isPublished && canUserAccessBatch(user, set.batchId);
      });
    },
    [db.practiceSets, canUserAccessBatch, canUserManageBatchSubject]
  );

  const getVisibleAnnouncements = useCallback(
    (user: UserProfile | null) => {
      if (!user) return [];
      if (user.role === 'super_admin') {
        return [...db.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
      const allowedBatches = new Set(getAccessibleBatchesForUser(user).map((b) => b.id));
      return db.announcements
        .filter((a) => a.batchIds.length === 0 || a.batchIds.some((bid) => allowedBatches.has(bid)))
        .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || b.createdAt.localeCompare(a.createdAt));
    },
    [db.announcements, getAccessibleBatchesForUser]
  );

  const checkLiveClassAccess = useCallback(
    (user: UserProfile | null, classId: string) => {
      const item = db.liveClasses.find((c) => c.id === classId);
      if (!item) return { allowed: false, reason: 'This class could not be found.' };
      if (!user) return { allowed: false, reason: 'Please sign in to access this classroom.' };
      if (user.role === 'super_admin') return { allowed: true, item };
      if (user.role === 'faculty') {
        return canUserManageBatchSubject(user, item.batchId, item.subjectId)
          ? { allowed: true, item }
          : { allowed: false, reason: 'You are not assigned to this batch and subject.' };
      }
      if (!item.isPublished || item.adminStatus === 'draft') {
        return { allowed: false, reason: 'This class is still a draft and not yet published to students.' };
      }
      if (!canUserAccessBatch(user, item.batchId)) {
        const batchName = db.batches.find((b) => b.id === item.batchId)?.name ?? 'another batch';
        return {
          allowed: false,
          reason: `Access denied by batch isolation: this class belongs to ${batchName}, and your account is not enrolled in it.`,
        };
      }
      return { allowed: true, item };
    },
    [db.liveClasses, db.batches, canUserAccessBatch, canUserManageBatchSubject]
  );

  const checkPracticeSetAccess = useCallback(
    (user: UserProfile | null, setId: string) => {
      const item = db.practiceSets.find((s) => s.id === setId);
      if (!item) return { allowed: false, reason: 'This practice set could not be found.' };
      if (!user) return { allowed: false, reason: 'Please sign in to attempt this practice set.' };
      if (user.role === 'super_admin') return { allowed: true, item };
      if (user.role === 'faculty') {
        return canUserManageBatchSubject(user, item.batchId, item.subjectId)
          ? { allowed: true, item }
          : { allowed: false, reason: 'You are not assigned to this batch.' };
      }
      if (!item.isPublished) {
        return { allowed: false, reason: 'This practice set has not been published yet.' };
      }
      if (!canUserAccessBatch(user, item.batchId)) {
        return {
          allowed: false,
          reason: 'Access denied: this practice set is restricted to another batch.',
        };
      }
      return { allowed: true, item };
    },
    [db.practiceSets, canUserAccessBatch, canUserManageBatchSubject]
  );

  const checkMaterialAccess = useCallback(
    (user: UserProfile | null, materialId: string) => {
      const item = db.materials.find((m) => m.id === materialId);
      if (!item) return { allowed: false, reason: 'Study material not found.' };
      if (!user) return { allowed: false, reason: 'Please sign in to view this material.' };
      if (user.role === 'super_admin') return { allowed: true, item };
      if (user.role === 'faculty') {
        return canUserManageBatchSubject(user, item.batchId, item.subjectId)
          ? { allowed: true, item }
          : { allowed: false, reason: 'Not assigned to this material batch.' };
      }
      if (!item.isPublished || !canUserAccessBatch(user, item.batchId)) {
        return { allowed: false, reason: 'Access denied: this material is not assigned to your batch.' };
      }
      return { allowed: true, item };
    },
    [db.materials, canUserAccessBatch, canUserManageBatchSubject]
  );

  // Mutations
  const updateSettings = useCallback((patch: Partial<InstitutionSettings>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      auditLogs: appendAudit(prev, actor, 'UPDATE_SETTINGS', 'institution', prev.settings.id, 'Updated institute branding & settings.'),
    }));
  }, []);

  const registerStudentAccount = useCallback(
    (input: { fullName: string; email: string; password: string; batchId: string }) => {
      const normalized = input.email.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists in the demo directory.' };
      }
      const now = new Date().toISOString();
      const newUser: UserProfile = {
        id: generateId('stu'),
        email: normalized,
        passwordDemo: input.password,
        fullName: input.fullName.trim(),
        role: 'student',
        avatarInitials: getInitials(input.fullName),
        enrollmentCode: `AA-2026-${Math.floor(400 + Math.random() * 599)}`,
        joinedAt: now,
        isActive: true,
        lastActiveAt: now,
      };
      setDb((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        enrollments: [
          ...prev.enrollments,
          { id: generateId('enr'), batchId: input.batchId, studentId: newUser.id, enrolledAt: now, status: 'active' },
        ],
      }));
      return { ok: true, user: newUser };
    },
    [db.users]
  );

  const createBatch = useCallback((input: Omit<Batch, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => {
    const now = new Date().toISOString();
    const created: Batch = { ...input, id: generateId('batch'), createdAt: now, updatedAt: now };
    setDb((prev) => ({
      ...prev,
      batches: [...prev.batches, created],
      auditLogs: appendAudit(prev, actor, 'CREATE_BATCH', 'batch', created.id, `Created batch "${created.name}".`),
    }));
    return created;
  }, []);

  const updateBatch = useCallback((id: string, patch: Partial<Batch>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      batches: prev.batches.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b)),
      auditLogs: appendAudit(prev, actor, 'UPDATE_BATCH', 'batch', id, `Updated batch settings.`),
    }));
  }, []);

  const toggleBatchArchive = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => {
      const target = prev.batches.find((b) => b.id === id);
      if (!target) return prev;
      return {
        ...prev,
        batches: prev.batches.map((b) =>
          b.id === id ? { ...b, isArchived: !b.isArchived, updatedAt: new Date().toISOString() } : b
        ),
        auditLogs: appendAudit(
          prev,
          actor,
          target.isArchived ? 'RESTORE_BATCH' : 'ARCHIVE_BATCH',
          'batch',
          id,
          `${target.isArchived ? 'Restored' : 'Archived'} batch "${target.name}".`
        ),
      };
    });
  }, []);

  const enrollStudent = useCallback((batchId: string, studentId: string, actor: UserProfile) => {
    setDb((prev) => {
      if (prev.enrollments.some((e) => e.batchId === batchId && e.studentId === studentId && e.status === 'active')) {
        return prev;
      }
      const existing = prev.enrollments.find((e) => e.batchId === batchId && e.studentId === studentId);
      const enrollments = existing
        ? prev.enrollments.map((e) => (e.id === existing.id ? { ...e, status: 'active' as const } : e))
        : [...prev.enrollments, { id: generateId('enr'), batchId, studentId, enrolledAt: new Date().toISOString(), status: 'active' as const }];
      return {
        ...prev,
        enrollments,
        auditLogs: appendAudit(prev, actor, 'ENROLL_STUDENT', 'batch_enrollment', batchId, `Enrolled student ${studentId} into batch ${batchId}.`),
      };
    });
  }, []);

  const unenrollStudent = useCallback((batchId: string, studentId: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      enrollments: prev.enrollments.filter((e) => !(e.batchId === batchId && e.studentId === studentId)),
      auditLogs: appendAudit(prev, actor, 'UNENROLL_STUDENT', 'batch_enrollment', batchId, `Removed student ${studentId} from batch ${batchId}.`),
    }));
  }, []);

  const createStudent = useCallback(
    (input: { fullName: string; email: string; phone?: string; batchId?: string }, actor: UserProfile) => {
      const now = new Date().toISOString();
      const student: UserProfile = {
        id: generateId('stu'),
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim(),
        role: 'student',
        passwordDemo: 'demo',
        avatarInitials: getInitials(input.fullName),
        enrollmentCode: `AA-2026-${Math.floor(400 + Math.random() * 599)}`,
        joinedAt: now,
        isActive: true,
        lastActiveAt: now,
      };
      setDb((prev) => ({
        ...prev,
        users: [student, ...prev.users],
        enrollments: input.batchId
          ? [...prev.enrollments, { id: generateId('enr'), batchId: input.batchId, studentId: student.id, enrolledAt: now, status: 'active' }]
          : prev.enrollments,
        auditLogs: appendAudit(prev, actor, 'CREATE_STUDENT', 'user', student.id, `Added student "${student.fullName}".`),
      }));
      return student;
    },
    []
  );

  const createFaculty = useCallback(
    (input: { fullName: string; email: string; phone?: string; specialization: string; bio?: string }, actor: UserProfile) => {
      const now = new Date().toISOString();
      const faculty: UserProfile = {
        id: generateId('fac'),
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim(),
        specialization: input.specialization.trim(),
        bio: input.bio?.trim(),
        role: 'faculty',
        passwordDemo: 'demo',
        avatarInitials: getInitials(input.fullName),
        joinedAt: now,
        isActive: true,
        lastActiveAt: now,
      };
      setDb((prev) => ({
        ...prev,
        users: [faculty, ...prev.users],
        auditLogs: appendAudit(prev, actor, 'CREATE_FACULTY', 'user', faculty.id, `Added faculty "${faculty.fullName}".`),
      }));
      return faculty;
    },
    []
  );

  const assignFaculty = useCallback((facultyId: string, batchId: string, subjectId: string, actor: UserProfile) => {
    setDb((prev) => {
      if (prev.facultyAssignments.some((fa) => fa.facultyId === facultyId && fa.batchId === batchId && fa.subjectId === subjectId)) {
        return prev;
      }
      return {
        ...prev,
        facultyAssignments: [...prev.facultyAssignments, { id: generateId('fa'), facultyId, batchId, subjectId }],
        auditLogs: appendAudit(prev, actor, 'ASSIGN_FACULTY', 'faculty_assignment', batchId, `Assigned faculty ${facultyId} to subject ${subjectId}.`),
      };
    });
  }, []);

  const removeFacultyAssignment = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      facultyAssignments: prev.facultyAssignments.filter((fa) => fa.id !== id),
      auditLogs: appendAudit(prev, actor, 'REMOVE_FACULTY_ASSIGNMENT', 'faculty_assignment', id, 'Removed faculty assignment.'),
    }));
  }, []);

  const createSubject = useCallback((subject: Omit<Subject, 'id'>, actor: UserProfile) => {
    const created: Subject = { ...subject, id: generateId('sub') };
    setDb((prev) => ({
      ...prev,
      subjects: [...prev.subjects, created],
      auditLogs: appendAudit(prev, actor, 'CREATE_SUBJECT', 'subject', created.id, `Created subject "${created.name}".`),
    }));
    return created;
  }, []);

  const updateSubject = useCallback((id: string, patch: Partial<Subject>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      auditLogs: appendAudit(prev, actor, 'UPDATE_SUBJECT', 'subject', id, 'Updated subject.'),
    }));
  }, []);

  const assignSubjectToBatch = useCallback(
    (batchId: string, subjectId: string, facultyId: string | undefined, actor: UserProfile) => {
      setDb((prev) => {
        if (prev.batchSubjects.some((bs) => bs.batchId === batchId && bs.subjectId === subjectId)) return prev;
        const maxOrder = prev.batchSubjects
          .filter((bs) => bs.batchId === batchId)
          .reduce((acc, bs) => Math.max(acc, bs.displayOrder), 0);
        return {
          ...prev,
          batchSubjects: [...prev.batchSubjects, { id: generateId('bs'), batchId, subjectId, facultyId, displayOrder: maxOrder + 1 }],
          auditLogs: appendAudit(prev, actor, 'ASSIGN_SUBJECT', 'batch_subject', batchId, `Assigned subject ${subjectId} to batch ${batchId}.`),
        };
      });
    },
    []
  );

  const removeSubjectFromBatch = useCallback((batchId: string, subjectId: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      batchSubjects: prev.batchSubjects.filter((bs) => !(bs.batchId === batchId && bs.subjectId === subjectId)),
      auditLogs: appendAudit(prev, actor, 'UNASSIGN_SUBJECT', 'batch_subject', batchId, `Unassigned subject ${subjectId} from batch ${batchId}.`),
    }));
  }, []);

  const createChapter = useCallback((input: Omit<Chapter, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => {
    const now = new Date().toISOString();
    const created: Chapter = { ...input, id: generateId('ch'), createdAt: now, updatedAt: now };
    setDb((prev) => ({
      ...prev,
      chapters: [...prev.chapters, created],
      auditLogs: appendAudit(prev, actor, 'CREATE_CHAPTER', 'chapter', created.id, `Created chapter "${created.title}".`),
    }));
    return created;
  }, []);

  const updateChapter = useCallback((id: string, patch: Partial<Chapter>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c)),
      auditLogs: appendAudit(prev, actor, 'UPDATE_CHAPTER', 'chapter', id, 'Updated chapter.'),
    }));
  }, []);

  const deleteChapter = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      chapters: prev.chapters.filter((c) => c.id !== id),
      auditLogs: appendAudit(prev, actor, 'DELETE_CHAPTER', 'chapter', id, 'Deleted chapter.'),
    }));
  }, []);

  const createLiveClass = useCallback((input: Omit<LiveClass, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => {
    const now = new Date().toISOString();
    const created: LiveClass = {
      ...input,
      id: generateId('cls'),
      publishedAt: input.isPublished ? input.publishedAt ?? now : undefined,
      createdAt: now,
      updatedAt: now,
    };
    setDb((prev) => ({
      ...prev,
      liveClasses: [created, ...prev.liveClasses],
      auditLogs: appendAudit(prev, actor, 'CREATE_LIVE_CLASS', 'live_class', created.id, `Created class "${created.title}".`),
    }));
    return created;
  }, []);

  const updateLiveClass = useCallback((id: string, patch: Partial<LiveClass>, actor: UserProfile) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      liveClasses: prev.liveClasses.map((c) =>
        c.id === id
          ? {
              ...c,
              ...patch,
              publishedAt: patch.isPublished ? c.publishedAt ?? now : patch.isPublished === false ? undefined : c.publishedAt,
              updatedAt: now,
            }
          : c
      ),
      auditLogs: appendAudit(prev, actor, 'UPDATE_LIVE_CLASS', 'live_class', id, `Updated class ${id}.`),
    }));
  }, []);

  const deleteLiveClass = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      liveClasses: prev.liveClasses.filter((c) => c.id !== id),
      auditLogs: appendAudit(prev, actor, 'DELETE_LIVE_CLASS', 'live_class', id, `Deleted class ${id}.`),
    }));
  }, []);

  const createMaterial = useCallback((input: Omit<StudyMaterial, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => {
    const now = new Date().toISOString();
    const created: StudyMaterial = { ...input, id: generateId('mat'), createdAt: now, updatedAt: now };
    setDb((prev) => ({
      ...prev,
      materials: [created, ...prev.materials],
      auditLogs: appendAudit(prev, actor, 'CREATE_MATERIAL', 'study_material', created.id, `Added material "${created.title}".`),
    }));
    return created;
  }, []);

  const updateMaterial = useCallback((id: string, patch: Partial<StudyMaterial>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => (m.id === id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m)),
      auditLogs: appendAudit(prev, actor, 'UPDATE_MATERIAL', 'study_material', id, 'Updated study material.'),
    }));
  }, []);

  const deleteMaterial = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== id),
      auditLogs: appendAudit(prev, actor, 'DELETE_MATERIAL', 'study_material', id, 'Deleted study material.'),
    }));
  }, []);

  const createQuestion = useCallback((input: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => {
    const now = new Date().toISOString();
    const created: Question = { ...input, id: generateId('q'), createdAt: now, updatedAt: now };
    setDb((prev) => ({
      ...prev,
      questions: [created, ...prev.questions],
      auditLogs: appendAudit(prev, actor, 'CREATE_QUESTION', 'question', created.id, 'Added question to bank.'),
    }));
    return created;
  }, []);

  const bulkAddQuestions = useCallback(
    (items: Array<Omit<Question, 'id' | 'createdAt' | 'updatedAt'>>, actor: UserProfile) => {
      const now = new Date().toISOString();
      const created = items.map((item) => ({ ...item, id: generateId('q'), createdAt: now, updatedAt: now }));
      setDb((prev) => ({
        ...prev,
        questions: [...created, ...prev.questions],
        auditLogs: appendAudit(prev, actor, 'IMPORT_QUESTIONS', 'question', 'csv-batch', `Imported ${created.length} questions via CSV.`),
      }));
      return created.length;
    },
    []
  );

  const updateQuestion = useCallback((id: string, patch: Partial<Question>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q)),
      auditLogs: appendAudit(prev, actor, 'UPDATE_QUESTION', 'question', id, 'Updated question.'),
    }));
  }, []);

  const deleteQuestion = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
      auditLogs: appendAudit(prev, actor, 'DELETE_QUESTION', 'question', id, 'Deleted question.'),
    }));
  }, []);

  const createPracticeSet = useCallback((input: Omit<PracticeSet, 'id' | 'createdAt' | 'updatedAt'>, actor: UserProfile) => {
    const now = new Date().toISOString();
    const created: PracticeSet = { ...input, id: generateId('set'), createdAt: now, updatedAt: now };
    setDb((prev) => ({
      ...prev,
      practiceSets: [created, ...prev.practiceSets],
      auditLogs: appendAudit(prev, actor, 'CREATE_PRACTICE_SET', 'practice_set', created.id, `Created "${created.title}".`),
    }));
    return created;
  }, []);

  const updatePracticeSet = useCallback((id: string, patch: Partial<PracticeSet>, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      practiceSets: prev.practiceSets.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s)),
      auditLogs: appendAudit(prev, actor, 'UPDATE_PRACTICE_SET', 'practice_set', id, 'Updated practice set.'),
    }));
  }, []);

  const deletePracticeSet = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      practiceSets: prev.practiceSets.filter((s) => s.id !== id),
      auditLogs: appendAudit(prev, actor, 'DELETE_PRACTICE_SET', 'practice_set', id, 'Deleted practice set.'),
    }));
  }, []);

  const submitPracticeAttempt = useCallback(
    (params: {
      practiceSetId: string;
      studentId: string;
      responses: SubmittedResponseMap;
      startedAt: string;
      durationSeconds: number;
      autoSubmitted?: boolean;
    }) => {
      const set = db.practiceSets.find((s) => s.id === params.practiceSetId);
      if (!set) return null;
      const attempt = evaluatePracticeAttempt({
        practiceSet: set,
        questions: db.questions,
        studentId: params.studentId,
        responses: params.responses,
        startedAt: params.startedAt,
        durationSeconds: params.durationSeconds,
        autoSubmitted: params.autoSubmitted,
      });
      setDb((prev) => ({ ...prev, attempts: [attempt, ...prev.attempts] }));
      return attempt;
    },
    [db.practiceSets, db.questions]
  );

  const createAnnouncement = useCallback(
    (input: Omit<Announcement, 'id' | 'createdAt' | 'readByUserIds'>, actor: UserProfile) => {
      const created: Announcement = {
        ...input,
        id: generateId('ann'),
        createdAt: new Date().toISOString(),
        readByUserIds: [actor.id],
      };
      setDb((prev) => ({
        ...prev,
        announcements: [created, ...prev.announcements],
        auditLogs: appendAudit(prev, actor, 'CREATE_ANNOUNCEMENT', 'announcement', created.id, `Published "${created.title}".`),
      }));
      return created;
    },
    []
  );

  const deleteAnnouncement = useCallback((id: string, actor: UserProfile) => {
    setDb((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
      auditLogs: appendAudit(prev, actor, 'DELETE_ANNOUNCEMENT', 'announcement', id, 'Deleted announcement.'),
    }));
  }, []);

  const markAnnouncementRead = useCallback((announcementId: string, userId: string) => {
    setDb((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId && !a.readByUserIds.includes(userId)
          ? { ...a, readByUserIds: [...a.readByUserIds, userId] }
          : a
      ),
    }));
  }, []);

  const markAllAnnouncementsRead = useCallback((userId: string) => {
    setDb((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.readByUserIds.includes(userId) ? a : { ...a, readByUserIds: [...a.readByUserIds, userId] }
      ),
    }));
  }, []);

  const toggleResourceProgress = useCallback(
    (
      userId: string,
      resourceType: 'live_class' | 'material' | 'chapter',
      resourceId: string,
      patch: { completed?: boolean; bookmarked?: boolean; personalNotes?: string }
    ) => {
      const now = new Date().toISOString();
      setDb((prev) => {
        const existing = prev.progress.find(
          (p) => p.userId === userId && p.resourceType === resourceType && p.resourceId === resourceId
        );
        if (existing) {
          return {
            ...prev,
            progress: prev.progress.map((p) => (p.id === existing.id ? { ...p, ...patch, updatedAt: now } : p)),
          };
        }
        return {
          ...prev,
          progress: [
            ...prev.progress,
            {
              id: generateId('prog'),
              userId,
              resourceType,
              resourceId,
              completed: patch.completed ?? false,
              bookmarked: patch.bookmarked ?? false,
              personalNotes: patch.personalNotes,
              updatedAt: now,
            },
          ],
        };
      });
    },
    []
  );

  const submitInquiry = useCallback((input: Omit<InquirySubmission, 'id' | 'createdAt'>) => {
    const created: InquirySubmission = {
      ...input,
      id: generateId('inq'),
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, inquiries: [created, ...prev.inquiries] }));
    return created;
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      db,
      isDemoMode: true,
      resetDemo,
      getEnrolledBatchIds,
      getAccessibleBatchesForUser,
      getFacultyAssignedBatchSubjectPairs,
      canUserAccessBatch,
      canUserManageBatchSubject,
      getVisibleChapters,
      getVisibleLiveClasses,
      getVisibleMaterials,
      getVisiblePracticeSets,
      getVisibleAnnouncements,
      checkLiveClassAccess,
      checkPracticeSetAccess,
      checkMaterialAccess,
      updateSettings,
      registerStudentAccount,
      createBatch,
      updateBatch,
      toggleBatchArchive,
      enrollStudent,
      unenrollStudent,
      createStudent,
      createFaculty,
      assignFaculty,
      removeFacultyAssignment,
      createSubject,
      updateSubject,
      assignSubjectToBatch,
      removeSubjectFromBatch,
      createChapter,
      updateChapter,
      deleteChapter,
      createLiveClass,
      updateLiveClass,
      deleteLiveClass,
      createMaterial,
      updateMaterial,
      deleteMaterial,
      createQuestion,
      bulkAddQuestions,
      updateQuestion,
      deleteQuestion,
      createPracticeSet,
      updatePracticeSet,
      deletePracticeSet,
      submitPracticeAttempt,
      createAnnouncement,
      deleteAnnouncement,
      markAnnouncementRead,
      markAllAnnouncementsRead,
      toggleResourceProgress,
      submitInquiry,
    }),
    [
      db,
      resetDemo,
      getEnrolledBatchIds,
      getAccessibleBatchesForUser,
      getFacultyAssignedBatchSubjectPairs,
      canUserAccessBatch,
      canUserManageBatchSubject,
      getVisibleChapters,
      getVisibleLiveClasses,
      getVisibleMaterials,
      getVisiblePracticeSets,
      getVisibleAnnouncements,
      checkLiveClassAccess,
      checkPracticeSetAccess,
      checkMaterialAccess,
      updateSettings,
      registerStudentAccount,
      createBatch,
      updateBatch,
      toggleBatchArchive,
      enrollStudent,
      unenrollStudent,
      createStudent,
      createFaculty,
      assignFaculty,
      removeFacultyAssignment,
      createSubject,
      updateSubject,
      assignSubjectToBatch,
      removeSubjectFromBatch,
      createChapter,
      updateChapter,
      deleteChapter,
      createLiveClass,
      updateLiveClass,
      deleteLiveClass,
      createMaterial,
      updateMaterial,
      deleteMaterial,
      createQuestion,
      bulkAddQuestions,
      updateQuestion,
      deleteQuestion,
      createPracticeSet,
      updatePracticeSet,
      deletePracticeSet,
      submitPracticeAttempt,
      createAnnouncement,
      deleteAnnouncement,
      markAnnouncementRead,
      markAllAnnouncementsRead,
      toggleResourceProgress,
      submitInquiry,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
