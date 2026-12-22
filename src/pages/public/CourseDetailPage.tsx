import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, FileText, Lock, Radio, ShieldCheck } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, EmptyState, FieldLabel, Input, SubjectIcon, Textarea } from '../../components/ui';

export const CourseDetailPage: React.FC = () => {
  const { batchId } = useParams();
  const { db, submitInquiry } = useData();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const batch = db.batches.find((b) => b.id === batchId);
  if (!batch) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Batch not found"
          description="The requested batch does not exist or may have been removed."
          action={
            <Link to="/courses">
              <Button variant="primary" size="sm">
                Back to courses
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const subjects = db.batchSubjects
    .filter((bs) => bs.batchId === batch.id)
    .map((bs) => db.subjects.find((s) => s.id === bs.subjectId))
    .filter(Boolean);
  const faculty = db.users.find((u) => u.id === batch.leadFacultyId);
  const chapters = db.chapters.filter((ch) => ch.batchId === batch.id && ch.isPublished && !ch.isArchived);
  const classCount = db.liveClasses.filter((c) => c.batchId === batch.id && c.isPublished).length;
  const matCount = db.materials.filter((m) => m.batchId === batch.id && m.isPublished).length;

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    submitInquiry({
      fullName: name.trim(),
      email: '',
      phone: phone.trim(),
      targetBatchId: batch.id,
      message: message.trim() || `Demo enrollment inquiry for ${batch.name}`,
      source: 'course_detail',
    });
    setSent(true);
    showToast('Demo enrollment inquiry saved', 'success', 'No payment was charged. Stored in local demo mode.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/courses"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#3156D9] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        All batches & courses
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2.5 py-1 text-xs font-bold text-white"
                style={{ backgroundColor: batch.accentColor }}
              >
                {batch.code}
              </span>
              <Badge tone="neutral">{batch.examCategory}</Badge>
              <Badge tone="green">
                <Lock className="h-3 w-3" /> Isolated batch
              </Badge>
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#172554]">{batch.name}</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">{batch.description}</p>
            <div className="mt-5 flex flex-wrap gap-4 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#3156D9]" />
                {batch.scheduleSummary}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Radio className="h-4 w-4 text-[#DC2626]" />
                {classCount} published classes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-[#16A34A]" />
                {matCount} PDF handouts
              </span>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-[#172554]">What is included</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {batch.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2 text-sm text-[#334155]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-[#172554]">Batch syllabus preview</h2>
            <div className="mt-4 space-y-4">
              {subjects.map((sub) => {
                if (!sub) return null;
                const subChapters = chapters.filter((ch) => ch.subjectId === sub.id);
                return (
                  <div key={sub.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="flex items-center gap-2">
                      <SubjectIcon iconKey={sub.iconKey} className="h-4.5 w-4.5 text-[#3156D9]" />
                      <h3 className="text-sm font-bold text-[#172554]">{sub.name}</h3>
                    </div>
                    {subChapters.length === 0 ? (
                      <p className="mt-2 text-xs text-[#64748B]">Chapters scheduled for upcoming release.</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {subChapters.map((ch) => (
                          <li
                            key={ch.id}
                            className="rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#334155]"
                          >
                            <span className="font-bold text-[#172554]">{ch.title}</span>
                            <span className="ml-2 text-[#64748B]">({ch.moduleName})</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          <Card className="p-6">
            <Badge tone="amber" className="mb-3">
              Demo enrollment / inquiry only
            </Badge>
            <h2 className="text-base font-bold text-[#172554]">Request demo access</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Payments are intentionally disabled in this demo. Submit an inquiry or sign in with a pre-seeded student account.
            </p>

            {sent ? (
              <div className="mt-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] p-4 text-xs text-[#166534]">
                <p className="font-bold">Inquiry submitted locally</p>
                <p className="mt-1">Try logging in immediately with the corresponding demo student account.</p>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="mt-4 space-y-3">
                <div>
                  <FieldLabel required>Your name</FieldLabel>
                  <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
                </div>
                <div>
                  <FieldLabel required>Phone number</FieldLabel>
                  <Input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 00000" />
                </div>
                <div>
                  <FieldLabel>Note (optional)</FieldLabel>
                  <Textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Questions about batch timing…" />
                </div>
                <Button type="submit" className="w-full" variant="primary">
                  Submit demo inquiry
                </Button>
              </form>
            )}

            <div className="mt-4 border-t border-[#E2E8F0] pt-4">
              <Link to="/login?role=student">
                <Button variant="outline" className="w-full" size="sm">
                  Explore as enrolled demo student
                </Button>
              </Link>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#64748B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
              Lead faculty: {faculty?.fullName ?? 'Assigned team'}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
};
