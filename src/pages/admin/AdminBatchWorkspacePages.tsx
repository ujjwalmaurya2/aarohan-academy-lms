import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Archive,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  History,
  Link2,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  ClassStatusBadge,
  ConfirmDialog,
  EmptyState,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  SubjectIcon,
  Textarea,
  VerificationBadge,
} from '../../components/ui';
import { BatchBanner } from '../../components/ui/BatchBanner';
import { ClassroomPlayer } from '../../components/classroom/ClassroomPlayer';
import { YouTubeDiagnosticsPanel } from '../../components/classroom/YouTubeDiagnosticsPanel';
import { YouTubeEmbedPlayer } from '../../components/classroom/YouTubeEmbedPlayer';
import {
  getPlaybackSourceLabel,
  resolvePlaybackSource,
  validateWhiteLabelInput,
  type WhiteLabelDetectionResult,
} from '../../lib/videoProviders';
import {
  fetchYouTubeMetadata,
  metadataToVerificationStatus,
  parseYouTubeUrl,
  type ParsedYouTubeUrl,
} from '../../lib/youtube';
import { formatDateTimeIST, formatFileSize } from '../../lib/utils';
import type {
  AdminClassStatus,
  Chapter,
  LiveClass,
  Subject,
  YouTubeLiveLifecycle,
  YouTubePlayerDiagnostic,
  YouTubeVideoMetadata,
} from '../../types/lms';

const DEFAULT_START = () => {
  const d = new Date(Date.now() + 2 * 3600_000);
  d.setMinutes(0, 0, 0);
  return d.toISOString().slice(0, 16);
};

// =============================================================================
// LEVEL 1: /admin/batches — Batch Boxes Hub + Create Batch with Pricing
// =============================================================================
export const AdminBatchesHubPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createBatch, updateBatch, toggleBatchArchive, enrollStudent } = useData();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [enrollBatchId, setEnrollBatchId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    examCategory: 'UPSC & State PCS',
    session: '2026-27',
    priceInr: 3999,
    originalPriceInr: 7999,
    validityLabel: '12 Months Validity',
    scheduleSummary: 'Mon–Sat · 06:00 PM – 08:00 PM IST',
    accentColor: '#3156D9',
    leadFacultyId: db.users.find((u) => u.role === 'faculty')?.id ?? '',
  });

  const openCreate = () => {
    setEditingBatchId(null);
    setForm({
      code: '',
      name: '',
      description: '',
      examCategory: 'UPSC & State PCS',
      session: '2026-27',
      priceInr: 3999,
      originalPriceInr: 7999,
      validityLabel: '12 Months Validity',
      scheduleSummary: 'Mon–Sat · 06:00 PM – 08:00 PM IST',
      accentColor: '#3156D9',
      leadFacultyId: db.users.find((u) => u.role === 'faculty')?.id ?? '',
    });
    setModalOpen(true);
  };

  const openEdit = (batchId: string) => {
    const b = db.batches.find((x) => x.id === batchId);
    if (!b) return;
    setEditingBatchId(b.id);
    setForm({
      code: b.code,
      name: b.name,
      description: b.description,
      examCategory: b.examCategory,
      session: b.session,
      priceInr: b.priceInr ?? 2999,
      originalPriceInr: b.originalPriceInr ?? 5999,
      validityLabel: b.validityLabel ?? '12 Months Validity',
      scheduleSummary: b.scheduleSummary,
      accentColor: b.accentColor,
      leadFacultyId: b.leadFacultyId,
    });
    setModalOpen(true);
  };

  const handleSaveBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.name.trim() || !form.code.trim()) return;
    const price = Number(form.priceInr) || 0;
    const mrp = Number(form.originalPriceInr) || 0;

    if (editingBatchId) {
      updateBatch(
        editingBatchId,
        {
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          description: form.description.trim(),
          examCategory: form.examCategory.trim(),
          session: form.session.trim(),
          priceInr: price > 0 ? price : undefined,
          originalPriceInr: mrp > 0 ? mrp : undefined,
          validityLabel: form.validityLabel.trim(),
          feeLabel: price > 0 ? `₹${price.toLocaleString('en-IN')} (Demo pricing)` : 'Inquiry only',
          scheduleSummary: form.scheduleSummary.trim(),
          accentColor: form.accentColor,
          leadFacultyId: form.leadFacultyId,
        },
        user
      );
      showToast('Batch updated', 'success', 'Changes reflect immediately in the Student Batches catalog.');
    } else {
      createBatch(
        {
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          description: form.description.trim() || 'Structured batch with live & recorded lectures, notes, DPPs, and PYQs.',
          examCategory: form.examCategory.trim(),
          session: form.session.trim(),
          priceInr: price > 0 ? price : undefined,
          originalPriceInr: mrp > 0 ? mrp : undefined,
          validityLabel: form.validityLabel.trim(),
          feeLabel: price > 0 ? `₹${price.toLocaleString('en-IN')} (Demo pricing)` : 'Inquiry only',
          scheduleSummary: form.scheduleSummary.trim(),
          highlights: [
            'Batch-isolated live & recorded classes',
            'Chapter-wise PDF notes & handouts',
            'Timed DPPs & sample PYQ practice',
            'Real-time student accuracy analytics',
          ],
          accentColor: form.accentColor,
          leadFacultyId: form.leadFacultyId,
          isPublished: true,
          isArchived: false,
        },
        user
      );
      showToast('New batch created', 'success', 'Open the batch workspace to add subjects, chapters, and video links.');
    }
    setModalOpen(false);
  };

  const students = db.users.filter((u) => u.role === 'student');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches & Curriculum Builder"
        description="Open any batch to customize its subjects, add chapters, and paste/fetch video links directly inside each chapter — matching the student portal structure."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create new batch
          </Button>
        }
      />

      <div className="grid gap-5 md:grid-cols-2">
        {db.batches.map((batch) => {
          const enrolledCount = db.enrollments.filter((e) => e.batchId === batch.id && e.status === 'active').length;
          const subjectCount = db.batchSubjects.filter((bs) => bs.batchId === batch.id).length;
          const chapterCount = db.chapters.filter((ch) => ch.batchId === batch.id && !ch.isArchived).length;
          const classCount = db.liveClasses.filter((c) => c.batchId === batch.id).length;

          return (
            <Card key={batch.id} className={`group flex flex-col overflow-hidden ${batch.isArchived ? 'opacity-70' : ''}`}>
              <BatchBanner
                batchId={batch.id}
                examCategory={batch.examCategory}
                accentColor={batch.accentColor}
                code={batch.code}
                aspectClassName="aspect-[16/7.2]"
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded-md px-2.5 py-0.5 text-xs font-bold text-white"
                      style={{ backgroundColor: batch.accentColor }}
                    >
                      {batch.code}
                    </span>
                    <Badge tone="neutral">{batch.examCategory}</Badge>
                  </div>
                  <Badge tone={batch.isArchived ? 'amber' : 'green'}>
                    {batch.isArchived ? 'Archived' : 'Active'}
                  </Badge>
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#172554]">{batch.name}</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {batch.scheduleSummary} · {batch.priceInr ? `₹${batch.priceInr.toLocaleString('en-IN')}` : batch.feeLabel}
                </p>

                <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg bg-[#F8FAFC] p-2.5 text-center text-xs">
                  <div>
                    <p className="font-bold text-[#172554] tabular-nums">{subjectCount}</p>
                    <p className="text-[10px] text-[#64748B]">Subjects</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#172554] tabular-nums">{chapterCount}</p>
                    <p className="text-[10px] text-[#64748B]">Chapters</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#172554] tabular-nums">{classCount}</p>
                    <p className="text-[10px] text-[#64748B]">Classes</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#172554] tabular-nums">{enrolledCount}</p>
                    <p className="text-[10px] text-[#64748B]">Students</p>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4">
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(batch.id)} title="Edit batch details & price">
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEnrollBatchId(batch.id);
                        setSelectedStudentId(students[0]?.id ?? '');
                      }}
                      title="Enroll student"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Enroll
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      title={batch.isArchived ? 'Restore batch' : 'Archive batch'}
                      onClick={() => {
                        if (!user) return;
                        toggleBatchArchive(batch.id, user);
                        showToast(batch.isArchived ? 'Batch restored' : 'Batch archived', 'info');
                      }}
                    >
                      {batch.isArchived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                    </Button>
                  </div>

                  <Link to={`/admin/batches/${batch.id}`}>
                    <Button size="sm" variant="primary">
                      Open batch
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Create / Edit Batch Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBatchId ? 'Edit batch details & pricing' : 'Create new batch'}
        description="New batches appear immediately in the Student Batches catalog with their pricing and custom subjects."
        size="lg"
      >
        <form onSubmit={handleSaveBatch} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel required>Batch code</FieldLabel>
              <Input required placeholder="e.g. BATCH-E" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div>
              <FieldLabel required>Exam category</FieldLabel>
              <Input required placeholder="e.g. IIT JEE / NEET / Railway" value={form.examCategory} onChange={(e) => setForm({ ...form, examCategory: e.target.value })} />
            </div>
          </div>
          <div>
            <FieldLabel required>Batch name</FieldLabel>
            <Input required placeholder="e.g. Batch E — Physics & Science Foundation" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <FieldLabel required>Offer Price (INR)</FieldLabel>
              <Input type="number" min={0} required value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: Number(e.target.value) })} />
            </div>
            <div>
              <FieldLabel>Original MRP (INR)</FieldLabel>
              <Input type="number" min={0} value={form.originalPriceInr} onChange={(e) => setForm({ ...form, originalPriceInr: Number(e.target.value) })} />
            </div>
            <div>
              <FieldLabel>Validity</FieldLabel>
              <Input value={form.validityLabel} onChange={(e) => setForm({ ...form, validityLabel: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Session</FieldLabel>
              <Input value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Theme color</FieldLabel>
              <Select value={form.accentColor} onChange={(e) => setForm({ ...form, accentColor: e.target.value })}>
                <option value="#3156D9">Royal Blue</option>
                <option value="#F59E0B">Warm Amber</option>
                <option value="#16A34A">Fresh Green</option>
                <option value="#9333EA">Violet</option>
                <option value="#172554">Deep Navy</option>
              </Select>
            </div>
          </div>
          <div>
            <FieldLabel>Schedule summary</FieldLabel>
            <Input value={form.scheduleSummary} onChange={(e) => setForm({ ...form, scheduleSummary: e.target.value })} />
          </div>
          <div>
            <FieldLabel>Description</FieldLabel>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">{editingBatchId ? 'Save changes' : 'Create batch'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(enrollBatchId)} onClose={() => setEnrollBatchId(null)} title="Enroll student into batch" size="md">
        <div className="space-y-4">
          <Select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName} ({s.email})</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEnrollBatchId(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!user || !enrollBatchId || !selectedStudentId) return;
                enrollStudent(enrollBatchId, selectedStudentId, user);
                showToast('Student enrolled', 'success');
                setEnrollBatchId(null);
              }}
            >
              Confirm enrollment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// =============================================================================
// LEVEL 2: /admin/batches/:batchId — Customize Subjects inside this Batch
// =============================================================================
export const AdminBatchDetailPage: React.FC = () => {
  const { batchId = '' } = useParams();
  const { user } = useAuth();
  const { db, assignSubjectToBatch, createSubject, removeSubjectFromBatch } = useData();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>('new');
  const [existingSubjectId, setExistingSubjectId] = useState('');
  const [newSub, setNewSub] = useState<{
    name: string;
    code: string;
    description: string;
    iconKey: Subject['iconKey'];
    accentColor: string;
  }>({
    name: '',
    code: '',
    description: '',
    iconKey: 'flask',
    accentColor: '#3156D9',
  });

  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch) {
    return (
      <EmptyState
        title="Batch not found"
        description="Return to the Batches hub to select or create a batch."
        action={<Link to="/admin/batches"><Button size="sm">Back to batches</Button></Link>}
      />
    );
  }

  const assignedLinks = db.batchSubjects
    .filter((bs) => bs.batchId === batch.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const assignedIds = new Set(assignedLinks.map((bs) => bs.subjectId));
  const unassignedSubjects = db.subjects.filter((s) => !assignedIds.has(s.id) && !s.isArchived);

  const openAddSubject = () => {
    setMode(unassignedSubjects.length > 0 ? 'existing' : 'new');
    setExistingSubjectId(unassignedSubjects[0]?.id ?? '');
    setNewSub({ name: '', code: '', description: '', iconKey: 'flask', accentColor: '#3156D9' });
    setModalOpen(true);
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (mode === 'existing') {
      if (!existingSubjectId) return;
      assignSubjectToBatch(batch.id, existingSubjectId, batch.leadFacultyId, user);
      showToast('Subject attached to batch', 'success');
    } else {
      if (!newSub.name.trim() || !newSub.code.trim()) return;
      const created = createSubject(
        {
          name: newSub.name.trim(),
          code: newSub.code.trim().toUpperCase(),
          description: newSub.description.trim() || `${newSub.name.trim()} curriculum for ${batch.code}.`,
          iconKey: newSub.iconKey,
          accentColor: newSub.accentColor,
          displayOrder: db.subjects.length + 1,
          isArchived: false,
        },
        user
      );
      assignSubjectToBatch(batch.id, created.id, batch.leadFacultyId, user);
      showToast(`Created & added "${created.name}"`, 'success', `Open it to add chapters and video links.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link to="/admin/batches" className="inline-flex items-center gap-1 font-semibold text-[#3156D9] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" />
          Batches
        </Link>
        <span>/</span>
        <span className="font-semibold text-[#172554]">{batch.name}</span>
      </div>

      <Card className="overflow-hidden">
        <div className="grid items-center md:grid-cols-[240px_1fr]">
          <BatchBanner
            batchId={batch.id}
            examCategory={batch.examCategory}
            accentColor={batch.accentColor}
            code={batch.code}
            aspectClassName="aspect-[16/9] md:aspect-auto md:h-full"
            className="border-b md:border-r md:border-b-0"
          />
          <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md px-2.5 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: batch.accentColor }}>
                  {batch.code}
                </span>
                <Badge tone="neutral">{batch.examCategory}</Badge>
                {batch.priceInr && <Badge tone="amber">₹{batch.priceInr.toLocaleString('en-IN')}</Badge>}
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#172554]">{batch.name}</h1>
              <p className="mt-1 text-xs text-[#64748B]">
                Customize subjects specifically for {batch.code}. Open any subject box to add chapters and paste live/recorded video links.
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={openAddSubject} className="shrink-0">
              <Plus className="h-4 w-4" />
              Add subject
            </Button>
          </div>
        </div>
      </Card>

      {assignedLinks.length === 0 ? (
        <EmptyState
          title="No subjects in this batch yet"
          description="Attach an existing subject or create a brand new custom subject like Physics, Economics, or Reasoning."
          action={
            <Button variant="primary" size="sm" onClick={openAddSubject}>
              <Plus className="h-4 w-4" /> Add first subject
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {assignedLinks.map((link) => {
            const sub = db.subjects.find((s) => s.id === link.subjectId);
            if (!sub) return null;
            const chCount = db.chapters.filter((c) => c.batchId === batch.id && c.subjectId === sub.id).length;
            const clsCount = db.liveClasses.filter((c) => c.batchId === batch.id && c.subjectId === sub.id).length;
            const matCount = db.materials.filter((m) => m.batchId === batch.id && m.subjectId === sub.id).length;
            return (
              <Card key={link.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: sub.accentColor }}
                  >
                    <SubjectIcon iconKey={sub.iconKey} className="h-6 w-6" />
                  </div>
                  <button
                    type="button"
                    title="Remove subject from batch"
                    onClick={() => {
                      if (!user) return;
                      removeSubjectFromBatch(batch.id, sub.id, user);
                      showToast(`Removed ${sub.name} from ${batch.code}`, 'info');
                    }}
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <h2 className="mt-4 text-lg font-bold text-[#172554]">{sub.name}</h2>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[#64748B]">{sub.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge tone="blue">{chCount} Chapters</Badge>
                  <Badge tone="neutral">{clsCount} Classes</Badge>
                  <Badge tone="green">{matCount} PDFs</Badge>
                </div>

                <Link to={`/admin/batches/${batch.id}/subjects/${sub.id}`} className="mt-4">
                  <Button variant="primary" size="sm" className="w-full">
                    Manage chapters & classes
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Existing OR Brand-New Custom Subject Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Add subject to ${batch.code}`}
        description="Attach an existing subject or create a brand-new custom subject (like Physics, Chemistry, or Reasoning) exclusively for your coaching."
        size="md"
      >
        <form onSubmit={handleAddSubject} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                mode === 'new' ? 'border-[#3156D9] bg-[#EEF2FF] text-[#3156D9]' : 'border-[#E2E8F0] bg-white text-[#475569]'
              }`}
            >
              + Create new subject
            </button>
            <button
              type="button"
              onClick={() => setMode('existing')}
              disabled={unassignedSubjects.length === 0}
              className={`rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-40 ${
                mode === 'existing' ? 'border-[#3156D9] bg-[#EEF2FF] text-[#3156D9]' : 'border-[#E2E8F0] bg-white text-[#475569]'
              }`}
            >
              Pick existing ({unassignedSubjects.length})
            </button>
          </div>

          {mode === 'existing' ? (
            <div>
              <FieldLabel required>Select subject</FieldLabel>
              <Select value={existingSubjectId} onChange={(e) => setExistingSubjectId(e.target.value)}>
                {unassignedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </Select>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel required>Subject name</FieldLabel>
                  <Input
                    required
                    placeholder="e.g. Physics"
                    value={newSub.name}
                    onChange={(e) => setNewSub({ ...newSub, name: e.target.value })}
                  />
                </div>
                <div>
                  <FieldLabel required>Short code</FieldLabel>
                  <Input
                    required
                    placeholder="e.g. PHY"
                    value={newSub.code}
                    onChange={(e) => setNewSub({ ...newSub, code: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>Icon</FieldLabel>
                  <Select
                    value={newSub.iconKey}
                    onChange={(e) => setNewSub({ ...newSub, iconKey: e.target.value as Subject['iconKey'] })}
                  >
                    <option value="flask">Science / Physics</option>
                    <option value="landmark">History</option>
                    <option value="scale">Polity / Law</option>
                    <option value="globe">Economics / World</option>
                    <option value="calculator">Maths / Quant</option>
                    <option value="brain">Reasoning</option>
                    <option value="newspaper">Current Affairs</option>
                    <option value="book">General</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel>Color</FieldLabel>
                  <Select
                    value={newSub.accentColor}
                    onChange={(e) => setNewSub({ ...newSub, accentColor: e.target.value })}
                  >
                    <option value="#3156D9">Royal Blue</option>
                    <option value="#F59E0B">Warm Amber</option>
                    <option value="#16A34A">Fresh Green</option>
                    <option value="#9333EA">Violet</option>
                    <option value="#0284C7">Sky Blue</option>
                    <option value="#DC2626">Red</option>
                  </Select>
                </div>
              </div>
              <div>
                <FieldLabel>Description</FieldLabel>
                <Textarea
                  rows={2}
                  placeholder="Topics covered under this subject…"
                  value={newSub.description}
                  onChange={(e) => setNewSub({ ...newSub, description: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">
              {mode === 'new' ? 'Create & attach subject' : 'Attach subject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// =============================================================================
// LEVEL 3: /admin/batches/:batchId/subjects/:subjectId — Manage Chapters
// =============================================================================
export const AdminBatchSubjectPage: React.FC = () => {
  const { batchId = '', subjectId = '' } = useParams();
  const { user } = useAuth();
  const { db, createChapter, updateChapter, deleteChapter } = useData();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null);
  const [form, setForm] = useState({
    moduleName: 'Core Module',
    title: '',
    description: '',
    isPublished: true,
  });

  const batch = db.batches.find((b) => b.id === batchId);
  const subject = db.subjects.find((s) => s.id === subjectId);

  if (!batch || !subject) {
    return (
      <EmptyState
        title="Subject workspace not found"
        description="Return to Batches to select a valid batch and subject."
        action={<Link to="/admin/batches"><Button size="sm">Back to batches</Button></Link>}
      />
    );
  }

  const chapters = db.chapters
    .filter((ch) => ch.batchId === batch.id && ch.subjectId === subject.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const handleCreateChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.title.trim()) return;
    createChapter(
      {
        batchId: batch.id,
        subjectId: subject.id,
        moduleName: form.moduleName.trim() || 'Core Module',
        title: form.title.trim(),
        description: form.description.trim() || `Chapter lessons, videos, and resources for ${subject.name}.`,
        learningObjectives: [],
        displayOrder: chapters.length + 1,
        isPublished: form.isPublished,
        isArchived: false,
      },
      user
    );
    showToast('Chapter added', 'success', 'Open the chapter to paste & fetch video links.');
    setModalOpen(false);
    setForm({ moduleName: form.moduleName, title: '', description: '', isPublished: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link to="/admin/batches" className="font-semibold text-[#3156D9] hover:underline">Batches</Link>
        <span>/</span>
        <Link to={`/admin/batches/${batch.id}`} className="font-semibold text-[#3156D9] hover:underline">{batch.code}</Link>
        <span>/</span>
        <span className="font-semibold text-[#172554]">{subject.name}</span>
      </div>

      <PageHeader
        title={`${subject.name} — Chapters (${batch.code})`}
        description={`Create and manage chapters inside ${batch.name} → ${subject.name}. Open any chapter to paste a video link, fetch & preview it, and auto-publish it into that chapter.`}
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add chapter
          </Button>
        }
      />

      {chapters.length === 0 ? (
        <EmptyState
          title={`No chapters inside ${subject.name} yet`}
          description="Create Chapter 1 to start attaching live classes, recorded videos, PDF notes, DPPs, and PYQs."
          action={
            <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Add Chapter 1
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {chapters.map((ch) => {
            const clsCount = db.liveClasses.filter((c) => c.chapterId === ch.id).length;
            const liveNow = db.liveClasses.some((c) => c.chapterId === ch.id && c.adminStatus === 'live');
            const matCount = db.materials.filter((m) => m.chapterId === ch.id).length;
            const setCount = db.practiceSets.filter((s) => s.chapterId === ch.id).length;
            return (
              <Card key={ch.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#3156D9]">{ch.moduleName}</span>
                    {liveNow && <Badge tone="red">Live</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title={ch.isPublished ? 'Unpublish chapter' : 'Publish chapter'}
                      onClick={() => {
                        if (!user) return;
                        updateChapter(ch.id, { isPublished: !ch.isPublished }, user);
                        showToast(ch.isPublished ? 'Chapter hidden from students' : 'Chapter published', 'success');
                      }}
                      className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9]"
                    >
                      {ch.isPublished ? <Eye className="h-4 w-4 text-[#16A34A]" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      title="Delete chapter"
                      onClick={() => setDeleteTarget(ch)}
                      className="rounded p-1 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h2 className="mt-2 text-base font-bold text-[#172554]">{ch.title}</h2>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-[#64748B]">{ch.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  <Badge tone={ch.isPublished ? 'green' : 'neutral'}>{ch.isPublished ? 'Published' : 'Draft'}</Badge>
                  <Badge tone="neutral">{clsCount} Classes</Badge>
                  <Badge tone="blue">{matCount} PDFs</Badge>
                  {setCount > 0 && <Badge tone="amber">{setCount} DPP/PYQ</Badge>}
                </div>

                <Link to={`/admin/batches/${batch.id}/subjects/${subject.id}/chapters/${ch.id}`} className="mt-4">
                  <Button variant="primary" size="sm" className="w-full">
                    Open chapter & add videos
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Add chapter inside ${subject.name}`} size="md">
        <form onSubmit={handleCreateChapter} className="space-y-4">
          <div>
            <FieldLabel required>Module / Unit name</FieldLabel>
            <Input required placeholder="e.g. Ancient History / Mechanics" value={form.moduleName} onChange={(e) => setForm({ ...form, moduleName: e.target.value })} />
          </div>
          <div>
            <FieldLabel required>Chapter title</FieldLabel>
            <Input required placeholder={`e.g. Chapter ${chapters.length + 1}: ...`} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <FieldLabel>Short description</FieldLabel>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
            Publish immediately to enrolled students
          </label>
          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Add chapter</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget && user) {
            deleteChapter(deleteTarget.id, user);
            showToast('Chapter deleted', 'success');
          }
        }}
        title="Delete chapter?"
        description={`Remove "${deleteTarget?.title}" from ${subject.name}?`}
        confirmLabel="Delete chapter"
      />
    </div>
  );
};

// =============================================================================
// LEVEL 4: /admin/batches/:batchId/subjects/:subjectId/chapters/:chapterId
// Inline Paste Link → Fetch & Preview → Auto-Publish straight inside Chapter!
// =============================================================================
export const AdminBatchChapterPage: React.FC = () => {
  const { batchId = '', subjectId = '', chapterId = '' } = useParams();
  const { user } = useAuth();
  const { db, createLiveClass, updateLiveClass, deleteLiveClass, createMaterial, deleteMaterial } = useData();
  const { showToast } = useToast();

  const [showBuilder, setShowBuilder] = useState(true);
  const [sourceMode, setSourceMode] = useState<'white_label' | 'youtube'>('white_label');
  const [wlEngineMode, setWlEngineMode] = useState<'auto' | 'bunny_stream' | 'cloudflare_stream'>('auto');
  const [wlPlaybackUrl, setWlPlaybackUrl] = useState('');
  const [wlLibraryId, setWlLibraryId] = useState('');
  const [wlVideoId, setWlVideoId] = useState('');
  const [wlCustomerCode, setWlCustomerCode] = useState('');
  const [wlIsLive, setWlIsLive] = useState(false);

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [ytResult, setYtResult] = useState<ParsedYouTubeUrl | null>(null);
  const [ytMetadata, setYtMetadata] = useState<YouTubeVideoMetadata | null>(null);
  const [ytPlayerDiag, setYtPlayerDiag] = useState<YouTubePlayerDiagnostic | null>(null);
  const [ytValidateTrigger, setYtValidateTrigger] = useState(0);
  const [ytPreviewActive, setYtPreviewActive] = useState(false);
  const [ytLifecycle, setYtLifecycle] = useState<YouTubeLiveLifecycle>('unknown');
  const [wlResult, setWlResult] = useState<WhiteLabelDetectionResult | null>(null);
  const [fetching, setFetching] = useState(false);

  const [classTitle, setClassTitle] = useState('');
  const [classDesc, setClassDesc] = useState('');
  const [classStatus, setClassStatus] = useState<AdminClassStatus>('live');
  const [scheduledStartLocal, setScheduledStartLocal] = useState(DEFAULT_START());
  const [detectedDurationMin, setDetectedDurationMin] = useState<number>(0);
  const [publishNow, setPublishNow] = useState(true);

  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfForm, setPdfForm] = useState({ title: '', fileName: 'chapter-notes.pdf', description: '', allowDownload: true });
  const [deleteClassTarget, setDeleteClassTarget] = useState<LiveClass | null>(null);

  const batch = db.batches.find((b) => b.id === batchId);
  const subject = db.subjects.find((s) => s.id === subjectId);
  const chapter = db.chapters.find((c) => c.id === chapterId && c.batchId === batchId && c.subjectId === subjectId);

  const chapterClasses = useMemo(
    () => db.liveClasses.filter((c) => c.chapterId === chapterId),
    [db.liveClasses, chapterId]
  );
  const chapterMaterials = useMemo(
    () => db.materials.filter((m) => m.chapterId === chapterId),
    [db.materials, chapterId]
  );
  const chapterSets = useMemo(
    () => db.practiceSets.filter((s) => s.chapterId === chapterId),
    [db.practiceSets, chapterId]
  );

  if (!batch || !subject || !chapter) {
    return (
      <EmptyState
        title="Chapter not found"
        description="Return to Batches to pick a valid chapter."
        action={<Link to="/admin/batches"><Button size="sm">Back to batches</Button></Link>}
      />
    );
  }

  const handleYouTubeInputChange = (val: string) => {
    setYoutubeUrl(val);
    setYtMetadata(null);
    setYtPlayerDiag(null);
    setYtPreviewActive(false);
    if (!val.trim()) {
      setYtResult(null);
      return;
    }
    // Instant local validation ONLY — no API request while typing
    setYtResult(parseYouTubeUrl(val));
  };

  const handleFetchYt = async (overrideUrl?: string) => {
    const raw = overrideUrl ?? youtubeUrl;
    const res = parseYouTubeUrl(raw);
    setYtResult(res);
    setYtPlayerDiag(null);
    if (!res.valid || !res.videoId) {
      setYtMetadata(null);
      setYtPreviewActive(false);
      showToast('Invalid YouTube URL', 'error', res.error);
      return;
    }
    setFetching(true);
    const meta = await fetchYouTubeMetadata(res);
    setFetching(false);
    setYtMetadata(meta);
    setYtPreviewActive(true);
    if (meta.liveStatusVerified) {
      setYtLifecycle(meta.liveLifecycle);
    }
    if (meta.title && !classTitle.trim()) {
      setClassTitle(meta.title);
    }
    if (meta.durationSeconds && meta.durationSeconds > 0) {
      setDetectedDurationMin(Math.max(1, Math.round(meta.durationSeconds / 60)));
    }
    if (meta.metadataStatus === 'loaded') {
      showToast(
        'Metadata fetched',
        'success',
        `Loaded details via ${meta.metadataSource === 'youtube_data_api' ? 'YouTube Data API' : 'official oEmbed'}. Click "Validate playback" to verify the embed.`
      );
    } else {
      showToast(
        'Video ID valid — metadata limited',
        'info',
        'You can still preview, validate playback, and save this class.'
      );
    }
  };

  const handleValidateYtPlayback = () => {
    const res = parseYouTubeUrl(youtubeUrl);
    setYtResult(res);
    if (!res.valid || !res.videoId) {
      showToast('Invalid YouTube URL', 'error', res.error);
      return;
    }
    setYtPreviewActive(true);
    setYtValidateTrigger((c) => c + 1);
    showToast('Validating YouTube playback…', 'info', 'Checking official embed initialization and error events.');
  };

  const handleFetchWl = () => {
    const res = validateWhiteLabelInput({
      engine: wlEngineMode,
      libraryId: wlLibraryId,
      videoId: wlVideoId,
      customerCode: wlCustomerCode,
      playbackUrl: wlPlaybackUrl,
    });
    setWlResult(res);
    setDetectedDurationMin(0);
    if (!res.valid) {
      if (res.isYouTubeUrl) {
        showToast(
          'YouTube link detected',
          'error',
          'Click "Switch to YouTube Link" or paste an authorized HLS/MP4 URL.'
        );
      } else {
        showToast('Invalid white-label source', 'error', res.error);
      }
      return;
    }
    const label = res.detectedSourceType
      ? getPlaybackSourceLabel(res.detectedSourceType, res.detectedEngine)
      : 'White-Label Video';
    showToast('Source validated & preview loaded', 'success', `Ready to save as ${label}.`);
  };

  const handleSwitchToYouTubeFromWarning = async () => {
    const targetUrl = wlResult?.youtubeUrl ?? wlPlaybackUrl;
    setSourceMode('youtube');
    setYoutubeUrl(targetUrl);
    setWlPlaybackUrl('');
    setWlResult(null);
    setDetectedDurationMin(0);
    await handleFetchYt(targetUrl);
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!classTitle.trim()) {
      showToast('Enter a class title first', 'error');
      return;
    }
    const start = new Date(scheduledStartLocal);
    const effectiveDurationMin = detectedDurationMin > 0 ? detectedDurationMin : 0;
    const end = new Date(start.getTime() + (effectiveDurationMin || 60) * 60_000);
    const facultyId = batch.leadFacultyId || db.users.find((u) => u.role === 'faculty')?.id || user.id;

    if (sourceMode === 'white_label') {
      const check = validateWhiteLabelInput({
        engine: wlEngineMode,
        libraryId: wlLibraryId,
        videoId: wlVideoId,
        customerCode: wlCustomerCode,
        playbackUrl: wlPlaybackUrl,
      });
      if (!check.valid || !check.detectedSourceType || !check.detectedEngine) {
        setWlResult(check);
        showToast(
          check.isYouTubeUrl ? 'YouTube link detected in White-Label mode' : 'Validate the white-label source first',
          'error',
          check.error
        );
        return;
      }
      const cfg = {
        engine: check.detectedEngine,
        libraryId: wlEngineMode === 'bunny_stream' ? wlLibraryId.trim() || undefined : undefined,
        videoId: wlEngineMode !== 'auto' ? wlVideoId.trim() || undefined : undefined,
        customerCode: wlEngineMode === 'cloudflare_stream' ? wlCustomerCode.trim() || undefined : undefined,
        playbackUrl: check.playbackUrl ?? (wlPlaybackUrl.trim() || undefined),
        isLiveStream: wlIsLive,
      };
      createLiveClass(
        {
          title: classTitle.trim(),
          description: classDesc.trim() || `Class inside ${batch.code} → ${subject.name} → ${chapter.title}.`,
          batchId: batch.id,
          subjectId: subject.id,
          chapterId: chapter.id,
          facultyId,
          playbackSourceType: check.detectedSourceType,
          videoProvider: 'white_label',
          whiteLabelConfig: cfg,
          youtubeUrl: '',
          youtubeVideoId: '',
          scheduledStartAt: start.toISOString(),
          scheduledEndAt: end.toISOString(),
          adminStatus: classStatus,
          verifiedStreamStatus: 'unverified',
          isPublished: publishNow,
          isRecordingAvailable: classStatus === 'completed',
          durationMinutes: effectiveDurationMin,
          attachedMaterialIds: chapterMaterials.map((m) => m.id),
          createdBy: user.id,
        },
        user
      );
    } else {
      const check = parseYouTubeUrl(youtubeUrl);
      if (!check.valid || !check.videoId || !check.canonicalUrl) {
        setYtResult(check);
        showToast('Validate the YouTube link first', 'error', check.error);
        return;
      }
      const nextLifecycle: YouTubeLiveLifecycle =
        ytMetadata?.liveStatusVerified ? ytMetadata.liveLifecycle : ytLifecycle;
      createLiveClass(
        {
          title: classTitle.trim(),
          description: classDesc.trim() || `Class inside ${batch.code} → ${subject.name} → ${chapter.title}.`,
          batchId: batch.id,
          subjectId: subject.id,
          chapterId: chapter.id,
          facultyId,
          playbackSourceType: 'youtube_embed',
          videoProvider: 'youtube',
          youtubeUrl: check.canonicalUrl,
          originalYoutubeUrl: check.originalUrl,
          youtubeVideoId: check.videoId,
          youtubeMetadata: ytMetadata ?? undefined,
          liveStreamState: nextLifecycle,
          thumbnailUrl: ytMetadata?.thumbnailUrl,
          scheduledStartAt: start.toISOString(),
          scheduledEndAt: end.toISOString(),
          adminStatus: classStatus,
          verifiedStreamStatus: metadataToVerificationStatus(ytMetadata ?? undefined),
          statusLastCheckedAt: ytPlayerDiag?.checkedAt ?? ytMetadata?.lastValidatedAt,
          isPublished: publishNow,
          isRecordingAvailable: classStatus === 'completed',
          recordingUrl: classStatus === 'completed' ? check.canonicalUrl : undefined,
          recordingVideoId: classStatus === 'completed' ? check.videoId : undefined,
          durationMinutes: effectiveDurationMin,
          attachedMaterialIds: chapterMaterials.map((m) => m.id),
          createdBy: user.id,
        },
        user
      );
    }

    showToast(
      `Added directly to ${chapter.title}`,
      'success',
      publishNow ? `Students in ${batch.code} → ${subject.name} → ${chapter.title} can watch it now.` : 'Saved as hidden draft.'
    );
    setClassTitle('');
    setClassDesc('');
    setYoutubeUrl('');
    setWlPlaybackUrl('');
    setYtResult(null);
    setYtMetadata(null);
    setYtPlayerDiag(null);
    setYtPreviewActive(false);
    setYtLifecycle('unknown');
    setWlResult(null);
    setDetectedDurationMin(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link to="/admin/batches" className="font-semibold text-[#3156D9] hover:underline">Batches</Link>
        <span>/</span>
        <Link to={`/admin/batches/${batch.id}`} className="font-semibold text-[#3156D9] hover:underline">{batch.code}</Link>
        <span>/</span>
        <Link to={`/admin/batches/${batch.id}/subjects/${subject.id}`} className="font-semibold text-[#3156D9] hover:underline">{subject.name}</Link>
        <span>/</span>
        <span className="font-semibold text-[#172554]">{chapter.title}</span>
      </div>

      <PageHeader
        title={chapter.title}
        description={`Locked scope: ${batch.name} → ${subject.name} → ${chapter.title}. Paste a video link, fetch & preview, and save — it appears automatically for students in this exact chapter.`}
        meta={
          <>
            <Badge tone="blue">{batch.code}</Badge>
            <Badge tone="violet">{subject.name}</Badge>
            <Badge tone={chapter.isPublished ? 'green' : 'neutral'}>
              {chapter.isPublished ? 'Published chapter' : 'Draft chapter'}
            </Badge>
          </>
        }
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => setPdfModalOpen(true)}>
              <FileText className="h-4 w-4" />
              + Add PDF Note
            </Button>
            <Button size="sm" variant="primary" onClick={() => setShowBuilder((v) => !v)}>
              <Plus className="h-4 w-4" />
              {showBuilder ? 'Hide link builder' : 'Add class / video link'}
            </Button>
          </>
        }
      />

      {/* ONE-STEP INLINE VIDEO LINK → FETCH → PREVIEW → PUBLISH BUILDER */}
      {showBuilder && (
        <Card className="border-[#3156D9]/35 bg-white p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <h2 className="text-base font-bold text-[#172554]">Paste Link, Fetch & Publish to this Chapter</h2>
              <p className="text-xs text-[#64748B]">
                Automatically attaches to <strong>{batch.code} → {subject.name} → {chapter.title}</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'white_label', label: 'White-Label Video' },
                  { id: 'youtube', label: 'YouTube Link' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSourceMode(opt.id);
                    setWlResult(null);
                    setYtResult(null);
                    setYtMetadata(null);
                    setYtPlayerDiag(null);
                    setYtPreviewActive(false);
                    setDetectedDurationMin(0);
                  }}
                  className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    sourceMode === opt.id
                      ? 'border-[#3156D9] bg-[#3156D9] text-white'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddClass} className="space-y-4">
            {sourceMode === 'white_label' ? (
              <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#172554]">
                    White-Label Video (Zero YouTube branding)
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
                    <input type="checkbox" checked={wlIsLive} onChange={(e) => setWlIsLive(e.target.checked)} />
                    Live stream mode
                  </label>
                </div>

                <div>
                  <FieldLabel>Hosting source</FieldLabel>
                  <Select
                    value={wlEngineMode}
                    onChange={(e) => {
                      setWlEngineMode(e.target.value as 'auto' | 'bunny_stream' | 'cloudflare_stream');
                      setWlResult(null);
                    }}
                  >
                    <option value="auto">Direct / Signed HLS (.m3u8) or MP4 URL (auto-detected)</option>
                    <option value="bunny_stream">Bunny Stream (Library ID + Video GUID)</option>
                    <option value="cloudflare_stream">Cloudflare Stream (Customer subdomain + UID)</option>
                  </Select>
                </div>

                {wlEngineMode === 'cloudflare_stream' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input placeholder="customer-xxx.cloudflarestream.com" value={wlCustomerCode} onChange={(e) => setWlCustomerCode(e.target.value)} />
                    <Input placeholder="32-char Stream UID" value={wlVideoId} onChange={(e) => setWlVideoId(e.target.value)} />
                  </div>
                )}

                {wlEngineMode === 'bunny_stream' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input placeholder="Bunny Library ID (numeric)" value={wlLibraryId} onChange={(e) => setWlLibraryId(e.target.value)} />
                    <Input placeholder="Bunny Video GUID" value={wlVideoId} onChange={(e) => setWlVideoId(e.target.value)} />
                  </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                    <Input
                      placeholder={
                        wlEngineMode === 'auto'
                          ? 'Paste authorized HLS (.m3u8) or MP4 (.mp4) URL — signed query params supported…'
                          : 'Optional signed HLS (.m3u8) or MP4 override URL…'
                      }
                      value={wlPlaybackUrl}
                      onChange={(e) => setWlPlaybackUrl(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Button type="button" variant="navy" onClick={handleFetchWl}>
                    <RefreshCw className="h-4 w-4" />
                    Fetch & Preview
                  </Button>
                </div>

                {wlEngineMode === 'auto' && (
                  <button
                    type="button"
                    className="text-[11px] font-semibold text-[#3156D9] underline"
                    onClick={() => {
                      setWlPlaybackUrl('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8');
                      setWlIsLive(false);
                    }}
                  >
                    Use authorized Mux HLS test stream (.m3u8)
                  </button>
                )}

                {wlResult && !wlResult.valid && wlResult.isYouTubeUrl && (
                  <div role="alert" className="flex flex-col gap-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E] sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                      <p className="font-medium leading-relaxed">{wlResult.error}</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="navy"
                      onClick={() => { void handleSwitchToYouTubeFromWarning(); }}
                      className="shrink-0"
                    >
                      Switch to YouTube Link
                    </Button>
                  </div>
                )}

                {wlResult && !wlResult.valid && !wlResult.isYouTubeUrl && (
                  <div role="alert" className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-3 py-2 text-xs text-[#991B1B]">
                    {wlResult.error}
                  </div>
                )}

                {wlResult && wlResult.valid && wlResult.detectedSourceType && wlResult.detectedEngine && (
                  <div className="space-y-3 pt-2">
                    <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#166534]">
                      <CheckCircle2 className="mr-1.5 inline h-4 w-4" />
                      {wlResult.summary}
                    </div>
                    <ClassroomPlayer
                      title={classTitle || chapter.title}
                      onDurationDetected={(sec) => {
                        setDetectedDurationMin(Math.max(1, Math.round(sec / 60)));
                      }}
                      source={{
                        sourceType: wlResult.detectedSourceType,
                        provider: 'white_label',
                        providerLabel: getPlaybackSourceLabel(wlResult.detectedSourceType, wlResult.detectedEngine),
                        engine: wlResult.detectedEngine,
                        classification: wlIsLive ? 'live' : 'recorded',
                        playbackUrl: wlResult.playbackUrl,
                        embedUrl: wlResult.embedUrl,
                        capabilities: {
                          customControls: Boolean(wlResult.playbackUrl),
                          seeking: !wlIsLive,
                          playbackSpeed: !wlIsLive,
                          volumeControl: true,
                          fullscreen: true,
                          nativeBrandingRemoved: true,
                          supportsSignedTokens: true,
                          supportsLiveStreaming: true,
                        },
                        valid: true,
                        disclosureNote: '',
                      }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                    <Input
                      placeholder="Paste YouTube link (watch?v=, youtu.be/, /live/, /shorts/, /embed/)"
                      value={youtubeUrl}
                      onChange={(e) => handleYouTubeInputChange(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Button type="button" variant="navy" onClick={() => { void handleFetchYt(); }} disabled={fetching}>
                    <RefreshCw className={`h-4 w-4 ${fetching ? 'animate-spin' : ''}`} />
                    {fetching ? 'Fetching…' : 'Fetch Details'}
                  </Button>
                  {ytResult?.valid && (
                    <Button type="button" variant="outline" onClick={handleValidateYtPlayback}>
                      Validate Playback
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      className="font-semibold text-[#3156D9] underline"
                      onClick={() => handleYouTubeInputChange('https://www.youtube.com/watch?v=M7lc1UVf-VE')}
                    >
                      Sample working embed
                    </button>
                    <button
                      type="button"
                      className="font-semibold text-[#DC2626] underline"
                      onClick={() => handleYouTubeInputChange('https://www.youtube.com/watch?v=xxxxxxxxxxx')}
                    >
                      Sample unavailable ID
                    </button>
                  </div>
                  <span className="text-[#64748B]">Uses the official YouTube embed player (YouTube branding may remain visible).</span>
                </div>
                <p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#92400E]">
                  Unlisted YouTube videos can be embedded when embedding is allowed, but anyone with the link can share them outside the LMS. Live-stream status stays <strong>Unknown</strong> unless verified by the server YouTube Data API proxy.
                </p>

                {ytResult && !ytResult.valid && (
                  <div role="alert" className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-3 py-2 text-xs text-[#991B1B]">
                    <strong className="mr-1.5">[{ytResult.errorCode}]</strong>
                    {ytResult.error}
                  </div>
                )}

                {ytResult && ytResult.valid && ytResult.videoId && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#166534]">
                      <span>
                        Parsed Video ID: <code>{ytResult.videoId}</code> ({ytResult.sourceFormat})
                        {ytResult.hasLivePathHint && (
                          <span className="ml-2 text-[#92400E]">· /live/ hint only (status not verified)</span>
                        )}
                      </span>
                      <VerificationBadge status={metadataToVerificationStatus(ytMetadata ?? undefined)} />
                    </div>

                    {ytPreviewActive && (
                      <YouTubeEmbedPlayer
                        videoId={ytResult.videoId}
                        title={classTitle || ytMetadata?.title || chapter.title}
                        liveLifecycle={ytLifecycle}
                        scheduledStartAt={scheduledStartLocal ? new Date(scheduledStartLocal).toISOString() : undefined}
                        hasLivePathHint={ytResult.hasLivePathHint}
                        startSeconds={ytResult.startSeconds}
                        validateTrigger={ytValidateTrigger}
                        onDurationDetected={(sec) => {
                          if (sec > 0) setDetectedDurationMin(Math.max(1, Math.round(sec / 60)));
                        }}
                        onDiagnosticChange={setYtPlayerDiag}
                        compact
                      />
                    )}

                    <YouTubeDiagnosticsPanel
                      videoId={ytResult.videoId}
                      originalUrl={ytResult.originalUrl}
                      metadata={ytMetadata}
                      playerDiagnostic={ytPlayerDiag}
                      liveLifecycle={ytLifecycle}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <FieldLabel required>Lecture title</FieldLabel>
                <Input
                  required
                  placeholder={`e.g. Lecture ${chapterClasses.length + 1}: Key Concepts`}
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <Select value={classStatus} onChange={(e) => setClassStatus(e.target.value as AdminClassStatus)}>
                  <option value="live">Live now</option>
                  <option value="scheduled">Scheduled (Upcoming)</option>
                  <option value="completed">Completed (Recording)</option>
                  <option value="draft">Draft</option>
                </Select>
              </div>
            </div>
            <p className="text-[11px] text-[#64748B]">
              {detectedDurationMin > 0 ? (
                <>Video duration auto-detected: <strong className="text-[#166534]">{detectedDurationMin} min</strong> (no manual entry needed).</>
              ) : (
                <>Video duration is detected automatically from the player (no manual duration entry required).</>
              )}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Schedule (Asia/Kolkata)</FieldLabel>
                <Input type="datetime-local" value={scheduledStartLocal} onChange={(e) => setScheduledStartLocal(e.target.value)} />
              </div>
              <div>
                <FieldLabel>Short description</FieldLabel>
                <Input placeholder="Optional topic notes…" value={classDesc} onChange={(e) => setClassDesc(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
                <input type="checkbox" checked={publishNow} onChange={(e) => setPublishNow(e.target.checked)} />
                Automatically show to {batch.code} students inside {chapter.title}
              </label>
              <Button type="submit" variant="primary">
                <CheckCircle2 className="h-4 w-4" />
                Save & Show in Chapter
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Existing Classes in this Chapter */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#172554]">
          Classes inside {chapter.title} ({chapterClasses.length})
        </h2>
        {chapterClasses.length === 0 ? (
          <EmptyState
            icon={<Radio className="h-5 w-5" />}
            title="No videos added to this chapter yet"
            description="Paste a video link above and click Fetch & Preview, then Save & Show in Chapter."
          />
        ) : (
          <div className="space-y-3">
            {chapterClasses.map((cls) => {
              const src = resolvePlaybackSource(cls);
              return (
                <Card key={cls.id} className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ClassStatusBadge status={cls.adminStatus} />
                      <Badge tone={src.provider === 'white_label' ? 'green' : 'neutral'}>{src.providerLabel}</Badge>
                      <Badge tone={cls.isPublished ? 'blue' : 'amber'}>{cls.isPublished ? 'Visible to students' : 'Hidden draft'}</Badge>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-[#172554]">{cls.title}</h3>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {formatDateTimeIST(cls.scheduledStartAt)} IST ·{' '}
                      {cls.durationMinutes > 0 ? `${cls.durationMinutes} min` : 'Duration: Auto'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {cls.adminStatus !== 'live' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          if (!user) return;
                          updateLiveClass(cls.id, { adminStatus: 'live', isPublished: true }, user);
                          showToast('Class is now Live!', 'success');
                        }}
                      >
                        Go Live
                      </Button>
                    )}
                    {cls.adminStatus === 'live' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          if (!user) return;
                          updateLiveClass(cls.id, { adminStatus: 'completed', isRecordingAvailable: true }, user);
                          showToast('Marked as Completed Recording', 'success');
                        }}
                      >
                        End & Record
                      </Button>
                    )}
                    <Link to={`/student/classes/${cls.id}`}>
                      <Button size="sm" variant="outline">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Preview
                      </Button>
                    </Link>
                    <button
                      type="button"
                      title={cls.isPublished ? 'Hide from students' : 'Publish'}
                      onClick={() => {
                        if (!user) return;
                        updateLiveClass(cls.id, { isPublished: !cls.isPublished }, user);
                        showToast(cls.isPublished ? 'Hidden from students' : 'Published to students', 'success');
                      }}
                      className="rounded-lg border border-[#E2E8F0] p-2 text-[#475569] hover:bg-[#F1F5F9]"
                    >
                      {cls.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      title="Delete class"
                      onClick={() => setDeleteClassTarget(cls)}
                      className="rounded-lg border border-[#E2E8F0] p-2 text-[#475569] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Chapter Notes & Practice Summary */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#172554]">PDF Notes ({chapterMaterials.length})</h3>
            <Button size="sm" variant="outline" onClick={() => setPdfModalOpen(true)}>+ Add PDF</Button>
          </div>
          {chapterMaterials.length === 0 ? (
            <p className="mt-3 text-xs text-[#64748B]">No notes attached to this chapter yet.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {chapterMaterials.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#172554]">{m.title}</p>
                    <p className="text-[11px] text-[#64748B]">{m.fileName} · {formatFileSize(m.fileSizeBytes)}</p>
                  </div>
                  <button type="button" onClick={() => user && deleteMaterial(m.id, user)} className="rounded p-1 text-[#64748B] hover:text-[#DC2626]">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-[#172554]">Linked DPPs & PYQs ({chapterSets.length})</h3>
          {chapterSets.length === 0 ? (
            <p className="mt-3 text-xs text-[#64748B]">Create DPPs or PYQ sets from the Assessment Engine sidebar section.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {chapterSets.map((s) => (
                <div key={s.id} className="flex items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs">
                  {s.category === 'pyq' ? <History className="h-4 w-4 text-[#9333EA]" /> : <ClipboardCheck className="h-4 w-4 text-[#F59E0B]" />}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#172554]">{s.title}</p>
                    <p className="text-[11px] text-[#64748B]">{s.questionIds.length} Qs · {s.totalMarks} marks</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Add PDF Modal */}
      <Modal open={pdfModalOpen} onClose={() => setPdfModalOpen(false)} title={`Add PDF note to ${chapter.title}`} size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            if (!pdfForm.fileName.toLowerCase().endsWith('.pdf')) {
              showToast('Only .pdf filenames are allowed', 'error');
              return;
            }
            createMaterial(
              {
                title: pdfForm.title,
                description: pdfForm.description || `Notes for ${chapter.title}.`,
                materialType: 'pdf_notes',
                batchId: batch.id,
                subjectId: subject.id,
                chapterId: chapter.id,
                fileName: pdfForm.fileName,
                mimeType: 'application/pdf',
                fileSizeBytes: 1_120_000,
                storageMode: 'demo_placeholder',
                allowDownload: pdfForm.allowDownload,
                isPublished: true,
                uploadedBy: user.id,
                previewSummary: [
                  `Attached directly inside ${batch.code} → ${subject.name} → ${chapter.title}.`,
                  pdfForm.description || 'Demo handout metadata stored locally.',
                ],
              },
              user
            );
            showToast('PDF added to chapter', 'success');
            setPdfModalOpen(false);
            setPdfForm({ title: '', fileName: 'chapter-notes.pdf', description: '', allowDownload: true });
          }}
        >
          <div><FieldLabel required>Note title</FieldLabel><Input required placeholder="e.g. Chapter 1 Quick Revision Sheet" value={pdfForm.title} onChange={(e) => setPdfForm({ ...pdfForm, title: e.target.value })} /></div>
          <div><FieldLabel required>PDF filename</FieldLabel><Input required value={pdfForm.fileName} onChange={(e) => setPdfForm({ ...pdfForm, fileName: e.target.value })} /></div>
          <div><FieldLabel>Description</FieldLabel><Textarea rows={2} value={pdfForm.description} onChange={(e) => setPdfForm({ ...pdfForm, description: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={pdfForm.allowDownload} onChange={(e) => setPdfForm({ ...pdfForm, allowDownload: e.target.checked })} /> Allow student download</label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPdfModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Add PDF to chapter</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteClassTarget)}
        onClose={() => setDeleteClassTarget(null)}
        onConfirm={() => {
          if (deleteClassTarget && user) {
            deleteLiveClass(deleteClassTarget.id, user);
            showToast('Class removed from chapter', 'success');
          }
        }}
        title="Delete this class?"
        description={`Remove "${deleteClassTarget?.title}" from ${chapter.title}?`}
        confirmLabel="Delete class"
      />
    </div>
  );
};
