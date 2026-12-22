import React, { useState } from 'react';
import { Archive, Edit3, Plus, RotateCcw, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  SubjectIcon,
  Textarea,
} from '../../components/ui';
import { formatDateOnlyIST } from '../../lib/utils';
import type { Chapter, Subject } from '../../types/lms';

export const AdminBatchesPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createBatch, toggleBatchArchive, assignSubjectToBatch, removeSubjectFromBatch, enrollStudent } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [subjectModalBatchId, setSubjectModalBatchId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(db.subjects[0]?.id ?? '');
  const [enrollBatchId, setEnrollBatchId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    examCategory: 'UPSC & State PCS',
    session: '2026-27',
    scheduleSummary: 'Mon–Sat · 06:00 PM – 08:00 PM IST',
    accentColor: '#3156D9',
    leadFacultyId: db.users.find((u) => u.role === 'faculty')?.id ?? '',
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.name.trim() || !form.code.trim()) return;
    createBatch(
      {
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        feeLabel: 'Demo batch (Inquiry only)',
        highlights: ['Batch-isolated live classes', 'PDF notes & DPPs', 'Analytics tracking'],
        isPublished: true,
        isArchived: false,
      },
      user
    );
    showToast('Batch created', 'success', `${form.name} is ready for subjects and chapters.`);
    setModalOpen(false);
    setForm({ ...form, code: '', name: '', description: '' });
  };

  const students = db.users.filter((u) => u.role === 'student');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch management"
        description="Create, configure, assign subjects, enroll students, or archive batches dynamically."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Create batch
          </Button>
        }
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {db.batches.map((batch) => {
          const enrolledCount = db.enrollments.filter((e) => e.batchId === batch.id && e.status === 'active').length;
          const assignedSubs = db.batchSubjects
            .filter((bs) => bs.batchId === batch.id)
            .map((bs) => db.subjects.find((s) => s.id === bs.subjectId))
            .filter((s): s is Subject => Boolean(s));
          const classCount = db.liveClasses.filter((c) => c.batchId === batch.id).length;

          return (
            <Card key={batch.id} className={`flex flex-col p-5 ${batch.isArchived ? 'opacity-70' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-md px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: batch.accentColor }}
                >
                  {batch.code}
                </span>
                <Badge tone={batch.isArchived ? 'amber' : 'green'}>
                  {batch.isArchived ? 'Archived' : 'Active'}
                </Badge>
              </div>
              <h2 className="mt-3 text-base font-bold text-[#172554]">{batch.name}</h2>
              <p className="mt-1 text-xs text-[#64748B]">{batch.examCategory} · {batch.session}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-[#F8FAFC] p-2.5 text-center text-xs">
                <div>
                  <p className="font-bold text-[#172554] tabular-nums">{enrolledCount}</p>
                  <p className="text-[10px] text-[#64748B]">Students</p>
                </div>
                <div>
                  <p className="font-bold text-[#172554] tabular-nums">{assignedSubs.length}</p>
                  <p className="text-[10px] text-[#64748B]">Subjects</p>
                </div>
                <div>
                  <p className="font-bold text-[#172554] tabular-nums">{classCount}</p>
                  <p className="text-[10px] text-[#64748B]">Classes</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {assignedSubs.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1 rounded bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#3156D9]"
                  >
                    {sub.code}
                    <button
                      type="button"
                      title={`Remove ${sub.name}`}
                      onClick={() => user && removeSubjectFromBatch(batch.id, sub.id, user)}
                      className="ml-0.5 text-[#3156D9]/70 hover:text-[#DC2626]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>

              <div className="mt-auto flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
                <Button size="sm" variant="outline" onClick={() => setSubjectModalBatchId(batch.id)}>
                  + Subject
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEnrollBatchId(batch.id);
                    setSelectedStudentId(students[0]?.id ?? '');
                  }}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Enroll
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (!user) return;
                    toggleBatchArchive(batch.id, user);
                    showToast(batch.isArchived ? 'Batch restored' : 'Batch archived', 'info');
                  }}
                >
                  {batch.isArchived ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create new batch" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel required>Batch code</FieldLabel>
              <Input required placeholder="BATCH-D" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div>
              <FieldLabel required>Session</FieldLabel>
              <Input required value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })} />
            </div>
          </div>
          <div>
            <FieldLabel required>Batch name</FieldLabel>
            <Input required placeholder="Batch D — Railway NTPC Sprint" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Exam category</FieldLabel>
              <Input value={form.examCategory} onChange={(e) => setForm({ ...form, examCategory: e.target.value })} />
            </div>
            <div>
              <FieldLabel>Accent color</FieldLabel>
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
            <Button type="submit" variant="primary">Create batch</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(subjectModalBatchId)} onClose={() => setSubjectModalBatchId(null)} title="Assign subject to batch" size="md">
        <div className="space-y-4">
          <Select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)}>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSubjectModalBatchId(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!user || !subjectModalBatchId || !selectedSubjectId) return;
                assignSubjectToBatch(subjectModalBatchId, selectedSubjectId, undefined, user);
                showToast('Subject assigned to batch', 'success');
                setSubjectModalBatchId(null);
              }}
            >
              Assign subject
            </Button>
          </div>
        </div>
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

export const AdminStudentsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createStudent, enrollStudent, unenrollStudent } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', batchId: db.batches[0]?.id ?? 'batch-a' });

  const students = db.users.filter(
    (u) =>
      u.role === 'student' &&
      (!search.trim() ||
        u.fullName.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students & enrollments"
        description="Add demo students and manage strict batch enrollment access."
        actions={
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add student
          </Button>
        }
      />
      <Input placeholder="Search students by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
              <tr>
                <th className="px-4 py-3 font-bold">Student</th>
                <th className="px-4 py-3 font-bold">Code</th>
                <th className="px-4 py-3 font-bold">Enrolled Batches</th>
                <th className="px-4 py-3 font-bold">Joined</th>
                <th className="px-4 py-3 text-right font-bold">Quick enroll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {students.map((stu) => {
                const enrolled = db.enrollments.filter((e) => e.studentId === stu.id && e.status === 'active');
                return (
                  <tr key={stu.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#172554]">{stu.fullName}</p>
                      <p className="text-[11px] text-[#64748B]">{stu.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">{stu.enrollmentCode}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {enrolled.map((enr) => {
                          const b = db.batches.find((x) => x.id === enr.batchId);
                          return (
                            <span key={enr.id} className="inline-flex items-center gap-1 rounded bg-[#EEF2FF] px-2 py-0.5 font-semibold text-[#3156D9]">
                              {b?.code}
                              <button
                                type="button"
                                onClick={() => user && unenrollStudent(enr.batchId, stu.id, user)}
                                className="hover:text-[#DC2626]"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">{formatDateOnlyIST(stu.joinedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Select
                        className="ml-auto h-8 w-36 text-xs"
                        defaultValue=""
                        onChange={(e) => {
                          if (!e.target.value || !user) return;
                          enrollStudent(e.target.value, stu.id, user);
                          showToast('Enrolled student', 'success');
                          e.target.value = '';
                        }}
                      >
                        <option value="">+ Add batch</option>
                        {db.batches.filter((b) => !b.isArchived).map((b) => (
                          <option key={b.id} value={b.id}>{b.code}</option>
                        ))}
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add demo student" size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            createStudent(form, user);
            showToast('Student added', 'success');
            setModalOpen(false);
            setForm({ fullName: '', email: '', phone: '', batchId: db.batches[0]?.id ?? 'batch-a' });
          }}
        >
          <div>
            <FieldLabel required>Full name</FieldLabel>
            <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div>
            <FieldLabel required>Email</FieldLabel>
            <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <FieldLabel>Initial batch</FieldLabel>
            <Select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
              {db.batches.filter((b) => !b.isArchived).map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add student</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminFacultyPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createFaculty, assignFaculty, removeFacultyAssignment } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [assignModal, setAssignModal] = useState<string | null>(null);
  const [batchId, setBatchId] = useState(db.batches[0]?.id ?? 'batch-a');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id ?? 'sub-hist');
  const [form, setForm] = useState({ fullName: '', email: '', specialization: '', bio: '' });

  const faculty = db.users.filter((u) => u.role === 'faculty');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty & permissions"
        description="Assign faculty explicitly to batches and subjects. Teachers only manage assigned content."
        actions={
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add faculty
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {faculty.map((fac) => {
          const assignments = db.facultyAssignments.filter((fa) => fa.facultyId === fac.id);
          return (
            <Card key={fac.id} className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#172554] text-sm font-bold text-white">
                  {fac.avatarInitials}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#172554]">{fac.fullName}</h2>
                  <p className="text-xs text-[#3156D9]">{fac.specialization}</p>
                </div>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">{fac.email}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {assignments.map((a) => (
                  <span key={a.id} className="inline-flex items-center gap-1 rounded bg-[#F3E8FF] px-2 py-0.5 text-[11px] font-semibold text-[#6B21A8]">
                    {db.batches.find((b) => b.id === a.batchId)?.code} · {db.subjects.find((s) => s.id === a.subjectId)?.code}
                    <button type="button" onClick={() => user && removeFacultyAssignment(a.id, user)}>×</button>
                  </span>
                ))}
              </div>
              <Button size="sm" variant="outline" className="mt-4" onClick={() => setAssignModal(fac.id)}>
                + Assign batch & subject
              </Button>
            </Card>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add faculty member" size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            createFaculty(form, user);
            showToast('Faculty added', 'success');
            setModalOpen(false);
            setForm({ fullName: '', email: '', specialization: '', bio: '' });
          }}
        >
          <div><FieldLabel required>Full name</FieldLabel><Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div><FieldLabel required>Email</FieldLabel><Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><FieldLabel required>Specialization</FieldLabel><Input required value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></div>
          <div><FieldLabel>Bio</FieldLabel><Textarea rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add faculty</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assignModal)} onClose={() => setAssignModal(null)} title="Assign faculty scope" size="md">
        <div className="space-y-4">
          <div>
            <FieldLabel>Batch</FieldLabel>
            <Select value={batchId} onChange={(e) => setBatchId(e.target.value)}>
              {db.batches.filter((b) => !b.isArchived).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </div>
          <div>
            <FieldLabel>Subject</FieldLabel>
            <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAssignModal(null)}>Cancel</Button>
            <Button onClick={() => {
              if (user && assignModal) {
                assignFaculty(assignModal, batchId, subjectId, user);
                showToast('Faculty assigned', 'success');
              }
              setAssignModal(null);
            }}>Save assignment</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const AdminSubjectsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createSubject } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<{
    name: string;
    code: string;
    description: string;
    accentColor: string;
    iconKey: Subject['iconKey'];
  }>({ name: '', code: '', description: '', accentColor: '#3156D9', iconKey: 'book' });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description="Manage reusable subjects that can be attached to multiple batches."
        actions={
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Create subject
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {db.subjects.map((sub) => (
          <Card key={sub.id} className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg text-white" style={{ backgroundColor: sub.accentColor }}>
                <SubjectIcon iconKey={sub.iconKey} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#172554]">{sub.name}</h2>
                <Badge tone="neutral">{sub.code}</Badge>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">{sub.description}</p>
            <p className="mt-3 text-[11px] font-semibold text-[#64748B]">
              Assigned to {db.batchSubjects.filter((bs) => bs.subjectId === sub.id).length} batch(es)
            </p>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create subject" size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            createSubject(
              { ...form, code: form.code.toUpperCase(), displayOrder: db.subjects.length + 1, isArchived: false },
              user
            );
            showToast('Subject created', 'success');
            setModalOpen(false);
            setForm({ name: '', code: '', description: '', accentColor: '#3156D9', iconKey: 'book' });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div><FieldLabel required>Name</FieldLabel><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Reasoning" /></div>
            <div><FieldLabel required>Code</FieldLabel><Input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="REAS" /></div>
          </div>
          <div><FieldLabel>Description</FieldLabel><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create subject</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminChaptersPage: React.FC = () => {
  const { user } = useAuth();
  const { db, getAccessibleBatchesForUser, getVisibleChapters, createChapter, updateChapter, deleteChapter } = useData();
  const { showToast } = useToast();
  const batches = getAccessibleBatchesForUser(user);
  const [batchFilter, setBatchFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Chapter | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Chapter | null>(null);
  const [form, setForm] = useState({
    batchId: batches[0]?.id ?? 'batch-a',
    subjectId: db.subjects[0]?.id ?? 'sub-hist',
    moduleName: 'Ancient History',
    title: '',
    description: '',
    isPublished: true,
    displayOrder: 1,
  });

  const chapters = getVisibleChapters(user, batchFilter === 'All' ? undefined : batchFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chapter management"
        description="Build modules and chapters dynamically under any batch and subject."
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setEditing(null);
              setForm({
                batchId: batches[0]?.id ?? 'batch-a',
                subjectId: db.subjects[0]?.id ?? 'sub-hist',
                moduleName: 'Core Module',
                title: '',
                description: '',
                isPublished: true,
                displayOrder: chapters.length + 1,
              });
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Create chapter
          </Button>
        }
      />

      <Select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="max-w-xs">
        <option value="All">All accessible batches</option>
        {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </Select>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
              <tr>
                <th className="px-4 py-3 font-bold">Chapter</th>
                <th className="px-4 py-3 font-bold">Batch</th>
                <th className="px-4 py-3 font-bold">Subject</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {chapters.map((ch) => (
                <tr key={ch.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#172554]">{ch.title}</p>
                    <p className="text-[11px] text-[#64748B]">{ch.moduleName}</p>
                  </td>
                  <td className="px-4 py-3"><Badge tone="blue">{db.batches.find((b) => b.id === ch.batchId)?.code}</Badge></td>
                  <td className="px-4 py-3">{db.subjects.find((s) => s.id === ch.subjectId)?.name}</td>
                  <td className="px-4 py-3">
                    <Badge tone={ch.isPublished ? 'green' : 'neutral'}>
                      {ch.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(ch);
                        setForm({
                          batchId: ch.batchId,
                          subjectId: ch.subjectId,
                          moduleName: ch.moduleName,
                          title: ch.title,
                          description: ch.description,
                          isPublished: ch.isPublished,
                          displayOrder: ch.displayOrder,
                        });
                        setModalOpen(true);
                      }}
                      className="rounded p-1.5 text-[#475569] hover:bg-[#EEF2FF] hover:text-[#3156D9]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ch)}
                      className="rounded p-1.5 text-[#475569] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit chapter' : 'Create chapter'} size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            if (editing) {
              updateChapter(editing.id, form, user);
              showToast('Chapter updated', 'success');
            } else {
              createChapter({ ...form, learningObjectives: [], isArchived: false }, user);
              showToast('Chapter created', 'success');
            }
            setModalOpen(false);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel required>Batch</FieldLabel>
              <Select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel required>Subject</FieldLabel>
              <Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          </div>
          <div><FieldLabel required>Module name</FieldLabel><Input required value={form.moduleName} onChange={(e) => setForm({ ...form, moduleName: e.target.value })} /></div>
          <div><FieldLabel required>Chapter title</FieldLabel><Input required placeholder="Chapter 3: Mauryan Empire" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><FieldLabel>Description</FieldLabel><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
            Publish immediately to students
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save changes' : 'Create chapter'}</Button>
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
        description={`Remove "${deleteTarget?.title}" from this curriculum?`}
        confirmLabel="Delete chapter"
      />
    </div>
  );
};
