import React, { useState } from 'react';
import { FileText, Megaphone, Plus, Save, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '../../components/ui';
import { PdfViewerModal } from '../../components/materials/PdfViewerModal';
import { formatDateOnlyIST, formatFileSize, formatRelativeTime } from '../../lib/utils';
import type { MaterialType, StudyMaterial } from '../../types/lms';

export const AdminMaterialsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createMaterial, deleteMaterial } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [activePdf, setActivePdf] = useState<StudyMaterial | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    materialType: 'pdf_notes' as MaterialType,
    batchId: db.batches[0]?.id ?? 'batch-a',
    subjectId: db.subjects[0]?.id ?? 'sub-hist',
    fileName: 'lecture-handout.pdf',
    allowDownload: true,
    isPublished: true,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study materials & PDF notes"
        description="Attach PDF notes, worksheets, and answer keys using the demo storage adapter (connect Supabase private storage for production signed downloads)."
        actions={
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add PDF material
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {db.materials.map((mat) => (
          <Card key={mat.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="flex items-center gap-1">
                <Badge tone="blue">{db.batches.find((b) => b.id === mat.batchId)?.code}</Badge>
                <Badge tone={mat.isPublished ? 'green' : 'neutral'}>{mat.isPublished ? 'Published' : 'Draft'}</Badge>
              </div>
            </div>
            <h2 className="mt-3 text-sm font-bold text-[#172554]">{mat.title}</h2>
            <p className="mt-1 flex-1 text-xs text-[#64748B]">{mat.fileName} · {formatFileSize(mat.fileSizeBytes)}</p>
            <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
              <span className="text-[11px] text-[#64748B]">{formatDateOnlyIST(mat.createdAt)}</span>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" onClick={() => setActivePdf(mat)}>Preview</Button>
                <button
                  type="button"
                  onClick={() => user && deleteMaterial(mat.id, user)}
                  className="rounded p-1.5 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add PDF study material (Demo adapter)" size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            if (!form.fileName.toLowerCase().endsWith('.pdf')) {
              showToast('Only .pdf filenames are accepted here', 'error', 'Executable files are blocked by upload policy.');
              return;
            }
            createMaterial(
              {
                ...form,
                mimeType: 'application/pdf',
                fileSizeBytes: 1_240_000,
                storageMode: 'demo_placeholder',
                uploadedBy: user.id,
                previewSummary: [
                  'Uploaded via Demo Mode adapter (stored locally as metadata only).',
                  form.description || 'Structured chapter notes ready for revision.',
                ],
              },
              user
            );
            showToast('Material metadata added', 'success', 'In production this uploads to private Supabase Storage.');
            setModalOpen(false);
          }}
        >
          <div><FieldLabel required>Title</FieldLabel><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><FieldLabel>Batch</FieldLabel><Select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>{db.batches.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}</Select></div>
            <div><FieldLabel>Subject</FieldLabel><Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>{db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
          </div>
          <div><FieldLabel required>PDF filename</FieldLabel><Input required value={form.fileName} onChange={(e) => setForm({ ...form, fileName: e.target.value })} /></div>
          <div><FieldLabel>Description</FieldLabel><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.allowDownload} onChange={(e) => setForm({ ...form, allowDownload: e.target.checked })} /> Allow student download</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Publish immediately</label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save material</Button>
          </div>
        </form>
      </Modal>

      <PdfViewerModal material={activePdf} onClose={() => setActivePdf(null)} />
    </div>
  );
};

export const AdminAnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, createAnnouncement, deleteAnnouncement } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    category: 'live_class' as 'live_class' | 'notes' | 'dpp' | 'test' | 'schedule' | 'general',
    targetBatchId: 'all',
    isPinned: false,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Publish batch-targeted notices to student dashboards. Push/email delivery adapters are ready for future integration."
        actions={
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Megaphone className="h-4 w-4" /> New announcement
          </Button>
        }
      />

      <div className="space-y-3">
        {db.announcements.map((ann) => (
          <Card key={ann.id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{ann.category.replace('_', ' ')}</Badge>
                <Badge tone="neutral">
                  {ann.batchIds.length === 0
                    ? 'All batches'
                    : ann.batchIds.map((id) => db.batches.find((b) => b.id === id)?.code).join(', ')}
                </Badge>
                <span className="text-xs text-[#64748B]">{formatRelativeTime(ann.createdAt)}</span>
              </div>
              <button
                type="button"
                onClick={() => user && deleteAnnouncement(ann.id, user)}
                className="rounded p-1 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <h2 className="mt-2 text-sm font-bold text-[#172554]">{ann.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">{ann.body}</p>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish announcement" size="md">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            createAnnouncement(
              {
                title: form.title,
                body: form.body,
                category: form.category,
                batchIds: form.targetBatchId === 'all' ? [] : [form.targetBatchId],
                authorId: user.id,
                isPinned: form.isPinned,
              },
              user
            );
            showToast('Announcement published', 'success');
            setModalOpen(false);
            setForm({ ...form, title: '', body: '' });
          }}
        >
          <div><FieldLabel required>Title</FieldLabel><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Category</FieldLabel>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })}>
                <option value="live_class">Live class reminder</option>
                <option value="notes">New notes alert</option>
                <option value="dpp">DPP deadline</option>
                <option value="test">Test announcement</option>
                <option value="schedule">Schedule change</option>
                <option value="general">General notice</option>
              </Select>
            </div>
            <div>
              <FieldLabel>Target batch</FieldLabel>
              <Select value={form.targetBatchId} onChange={(e) => setForm({ ...form, targetBatchId: e.target.value })}>
                <option value="all">All batches</option>
                {db.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </div>
          </div>
          <div><FieldLabel required>Message</FieldLabel><Textarea rows={3} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Publish notice</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const AdminAnalyticsPage: React.FC = () => {
  const { db } = useData();

  const batchStats = db.batches.map((b) => ({
    name: b.code,
    students: db.enrollments.filter((e) => e.batchId === b.id && e.status === 'active').length,
    classes: db.liveClasses.filter((c) => c.batchId === b.id).length,
    materials: db.materials.filter((m) => m.batchId === b.id).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institute analytics"
        description="Metrics calculated directly from current demo store records."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-base font-bold text-[#172554]">Batch-wise enrollment & content</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={batchStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="students" name="Students" fill="#3156D9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="classes" name="Classes" fill="#16A34A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="materials" name="PDFs" fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="text-base font-bold text-[#172554]">Assessment snapshot</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Total questions</p>
              <p className="mt-1 text-2xl font-bold text-[#172554] tabular-nums">{db.questions.length}</p>
            </div>
            <div className="rounded-lg bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Logged attempts</p>
              <p className="mt-1 text-2xl font-bold text-[#3156D9] tabular-nums">{db.attempts.length}</p>
            </div>
            <div className="rounded-lg bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Avg accuracy</p>
              <p className="mt-1 text-2xl font-bold text-[#16A34A] tabular-nums">
                {db.attempts.length > 0
                  ? `${Math.round(db.attempts.reduce((s, a) => s + a.accuracyPercent, 0) / db.attempts.length)}%`
                  : '—'}
              </p>
            </div>
            <div className="rounded-lg bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">Public inquiries</p>
              <p className="mt-1 text-2xl font-bold text-[#F59E0B] tabular-nums">{db.inquiries.length}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, updateSettings } = useData();
  const { showToast } = useToast();
  const [form, setForm] = useState(db.settings);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institute settings & branding"
        description="Customize the academy name, contact details, and defaults reflected immediately across the public site and portals."
      />
      <Card className="max-w-3xl p-6">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            updateSettings(form, user);
            showToast('Settings saved', 'success', 'Branding updated across public website and portals.');
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div><FieldLabel required>Institute name</FieldLabel><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><FieldLabel>Timezone</FieldLabel><Input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} /></div>
          </div>
          <div><FieldLabel>Tagline</FieldLabel><Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><FieldLabel>Support email</FieldLabel><Input value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} /></div>
            <div><FieldLabel>Support phone</FieldLabel><Input value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} /></div>
          </div>
          <div><FieldLabel>Address</FieldLabel><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="flex flex-wrap gap-5 pt-2 text-xs">
            <label className="flex items-center gap-2 font-medium text-[#172554]">
              <input type="checkbox" checked={form.allowStudentSignup} onChange={(e) => setForm({ ...form, allowStudentSignup: e.target.checked })} />
              Allow student demo signup
            </label>
            <label className="flex items-center gap-2 font-medium text-[#172554]">
              <input type="checkbox" checked={form.demoBannerVisible} onChange={(e) => setForm({ ...form, demoBannerVisible: e.target.checked })} />
              Show demo transparency banner
            </label>
          </div>
          <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
            <Button type="submit" variant="primary">
              <Save className="h-4 w-4" /> Save settings
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
