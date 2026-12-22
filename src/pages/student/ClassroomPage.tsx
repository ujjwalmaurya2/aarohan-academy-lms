import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { ClassroomPlayer } from '../../components/classroom/ClassroomPlayer';
import { resolvePlaybackSource } from '../../lib/videoProviders';
import { getLiveLifecycleLabel } from '../../lib/youtube';
import { PdfViewerModal } from '../../components/materials/PdfViewerModal';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  ClassStatusBadge,
  Textarea,
  VerificationBadge,
} from '../../components/ui';
import { formatDateTimeIST, formatFileSize } from '../../lib/utils';
import type { StudyMaterial } from '../../types/lms';

export const ClassroomPage: React.FC = () => {
  const { classId = '' } = useParams();
  const { user } = useAuth();
  const { db, checkLiveClassAccess, getVisibleLiveClasses, toggleResourceProgress } = useData();
  const { showToast } = useToast();

  const access = checkLiveClassAccess(user, classId);
  const existingProgress =
    user && access.item
      ? db.progress.find((p) => p.userId === user.id && p.resourceType === 'live_class' && p.resourceId === access.item!.id)
      : undefined;

  const [notes, setNotes] = useState(existingProgress?.personalNotes ?? '');
  const [activePdf, setActivePdf] = useState<StudyMaterial | null>(null);
  const [liveDetectedMinutes, setLiveDetectedMinutes] = useState<number>(0);

  useEffect(() => {
    setNotes(existingProgress?.personalNotes ?? '');
    setLiveDetectedMinutes(0);
  }, [classId, existingProgress?.personalNotes]);

  if (!access.allowed || !access.item) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card className="border-[#DC2626]/30 bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#172554]">Access denied</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {access.reason ?? 'You do not have permission to view this classroom.'}
          </p>
          <p className="mt-3 rounded-lg bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
            This confirms strict batch isolation: students cannot bypass enrollment checks by editing the URL. In production, PostgreSQL RLS enforces the same denial on the server.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to="/student">
              <Button variant="primary" size="sm">
                Return to dashboard
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="sm">
                Switch demo account
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const cls = access.item;
  const playbackSource = resolvePlaybackSource(cls);
  const batch = db.batches.find((b) => b.id === cls.batchId);
  const subject = db.subjects.find((s) => s.id === cls.subjectId);
  const chapter = db.chapters.find((c) => c.id === cls.chapterId);
  const faculty = db.users.find((u) => u.id === cls.facultyId);

  const attachedMaterials = db.materials.filter(
    (m) => cls.attachedMaterialIds.includes(m.id) && (user?.role !== 'student' || m.isPublished)
  );

  const chapterLessons = getVisibleLiveClasses(user, cls.batchId).filter(
    (c) => c.chapterId === cls.chapterId
  );
  const idx = chapterLessons.findIndex((c) => c.id === cls.id);
  const prevLesson = idx > 0 ? chapterLessons[idx - 1] : null;
  const nextLesson = idx >= 0 && idx < chapterLessons.length - 1 ? chapterLessons[idx + 1] : null;

  const isCompleted = Boolean(existingProgress?.completed);

  const handleSaveNotes = () => {
    if (!user) return;
    toggleResourceProgress(user.id, 'live_class', cls.id, { personalNotes: notes });
    showToast('Personal notes saved', 'success', 'Saved locally in your demo profile.');
  };

  const handleToggleComplete = () => {
    if (!user) return;
    toggleResourceProgress(user.id, 'live_class', cls.id, { completed: !isCompleted });
    showToast(!isCompleted ? 'Lesson marked completed' : 'Lesson marked incomplete', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={
            user?.role === 'student'
              ? `/student/batches/${cls.batchId}/subjects/${cls.subjectId}/chapters/${cls.chapterId}`
              : '/admin/live-classes'
          }
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3156D9] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {chapter?.title ?? 'chapter'}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <ClassStatusBadge status={cls.adminStatus} />
          <Badge tone={playbackSource.sourceType === 'youtube_embed' ? 'neutral' : 'green'}>
            {playbackSource.providerLabel}
          </Badge>
          {playbackSource.sourceType === 'youtube_embed' && (
            <>
              <VerificationBadge status={cls.verifiedStreamStatus} />
              {cls.liveStreamState && cls.liveStreamState !== 'unknown' && (
                <Badge
                  tone={
                    cls.liveStreamState === 'live'
                      ? 'red'
                      : cls.liveStreamState === 'scheduled' || cls.liveStreamState === 'waiting'
                        ? 'amber'
                        : cls.liveStreamState === 'completed'
                          ? 'green'
                          : 'neutral'
                  }
                >
                  {getLiveLifecycleLabel(cls.liveStreamState)}
                </Badge>
              )}
            </>
          )}
        </div>
      </div>

      {/* Branded Classroom Header */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#172554] px-5 py-3 text-white">
          <BrandLogo name={db.settings.name} subtitle={`${batch?.code ?? ''} · ${subject?.name ?? ''}`} inverted />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={isCompleted ? 'secondary' : 'outline'}
              className={!isCompleted ? 'border-white/25 bg-white/10 text-white hover:bg-white/20' : ''}
              onClick={handleToggleComplete}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompleted ? 'Completed' : 'Mark complete'}
            </Button>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <ClassroomPlayer
            liveClass={cls}
            source={playbackSource}
            title={cls.title}
            brandName={db.settings.name}
            liveLifecycle={cls.liveStreamState}
            scheduledStartAt={cls.scheduledStartAt}
            onDurationDetected={(sec) => {
              if (sec > 0) setLiveDetectedMinutes(Math.max(1, Math.round(sec / 60)));
            }}
          />
          {playbackSource.sourceType === 'youtube_embed' && playbackSource.youtubeDisclaimer && (
            <p className="mt-2.5 text-[11px] text-[#64748B]">
              {playbackSource.youtubeDisclaimer}
            </p>
          )}
          {playbackSource.sourceType !== 'youtube_embed' && playbackSource.disclosureNote && (
            <p className="mt-2.5 text-[11px] text-[#64748B]">
              {playbackSource.disclosureNote}
            </p>
          )}

          <div className="mt-5 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 md:flex-row md:items-start">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <Badge tone="blue">{batch?.name}</Badge>
                <Badge tone="neutral">{chapter?.title}</Badge>
              </div>
              <h1 className="text-xl font-bold text-[#172554]">{cls.title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{cls.description}</p>
            </div>
            <div className="shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#475569]">
              <p className="font-bold text-[#172554]">{faculty?.fullName ?? 'Faculty'}</p>
              <p className="mt-1 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#3156D9]" />
                {formatDateTimeIST(cls.scheduledStartAt)} IST
              </p>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Duration:{' '}
                {liveDetectedMinutes > 0
                  ? `${liveDetectedMinutes} min`
                  : cls.durationMinutes > 0
                    ? `${cls.durationMinutes} min`
                    : 'Auto (from player)'}
              </p>
            </div>
          </div>

          {/* Prev / Next Navigation */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            {prevLesson ? (
              <Link to={`/student/classes/${prevLesson.id}`}>
                <Button variant="outline" size="sm">
                  <ChevronLeft className="h-4 w-4" />
                  Previous lesson
                </Button>
              </Link>
            ) : (
              <span />
            )}
            {nextLesson && (
              <Link to={`/student/classes/${nextLesson.id}`}>
                <Button variant="outline" size="sm">
                  Next lesson
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Resources & Faculty Summary */}
        <div className="space-y-5 lg:col-span-7">
          <Card className="p-5">
            <h2 className="text-base font-bold text-[#172554]">Class resources & PDFs</h2>
            {attachedMaterials.length === 0 ? (
              <p className="mt-2 text-xs text-[#64748B]">No PDF handouts attached to this class yet.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {attachedMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#16A34A]">
                        <FileText className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#172554]">{mat.title}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {mat.fileName} · {formatFileSize(mat.fileSizeBytes)}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setActivePdf(mat)}>
                      Open PDF
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {cls.classNotes && (
            <Card className="p-5">
              <h2 className="text-base font-bold text-[#172554]">Faculty lecture summary</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">{cls.classNotes}</p>
            </Card>
          )}
        </div>

        {/* Personal Notes */}
        <div className="lg:col-span-5">
          <Card className="p-5">
            <h2 className="text-base font-bold text-[#172554]">My personal notes</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Stored privately in your demo profile for quick revision.
            </p>
            <Textarea
              rows={6}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write key timestamps, definitions, or questions to ask in doubt sessions…"
              className="mt-3"
            />
            <Button size="sm" variant="primary" className="mt-3" onClick={handleSaveNotes}>
              <Save className="h-3.5 w-3.5" />
              Save notes
            </Button>
          </Card>
        </div>
      </div>

      <PdfViewerModal material={activePdf} onClose={() => setActivePdf(null)} />
    </div>
  );
};
