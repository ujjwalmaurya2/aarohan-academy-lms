import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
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
  Textarea,
  VerificationBadge,
} from '../../components/ui';
import { ClassroomPlayer } from '../../components/classroom/ClassroomPlayer';
import { YouTubeDiagnosticsPanel } from '../../components/classroom/YouTubeDiagnosticsPanel';
import { YouTubeEmbedPlayer } from '../../components/classroom/YouTubeEmbedPlayer';
import {
  getPersistedSourceType,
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
import { formatDateTimeIST, formatRelativeTime } from '../../lib/utils';
import type {
  AdminClassStatus,
  LiveClass,
  PlaybackSourceType,
  YouTubeLiveLifecycle,
  YouTubePlayerDiagnostic,
  YouTubeVideoMetadata,
} from '../../types/lms';

const DEFAULT_START = () => {
  const d = new Date(Date.now() + 2 * 3600_000);
  d.setMinutes(0, 0, 0);
  return d.toISOString().slice(0, 16);
};

interface ClassFormState {
  title: string;
  description: string;
  batchId: string;
  subjectId: string;
  chapterId: string;
  facultyId: string;
  scheduledStartLocal: string;
  durationMinutes: number;
  sourceMode: 'white_label' | 'youtube';
  wlEngineMode: 'auto' | 'bunny_stream' | 'cloudflare_stream';
  youtubeUrl: string;
  wlLibraryId: string;
  wlVideoId: string;
  wlCustomerCode: string;
  wlPlaybackUrl: string;
  wlIsLiveStream: boolean;
  adminStatus: AdminClassStatus;
  isPublished: boolean;
  isRecordingAvailable: boolean;
  attachedMaterialIds: string[];
  classNotes: string;
  simulateUnavailable: boolean;
}

export const AdminLiveClassesPage: React.FC<{ recordedOnly?: boolean }> = ({ recordedOnly = false }) => {
  const { user } = useAuth();
  const {
    db,
    getAccessibleBatchesForUser,
    getVisibleLiveClasses,
    getVisibleChapters,
    createLiveClass,
    updateLiveClass,
    deleteLiveClass,
  } = useData();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const batches = getAccessibleBatchesForUser(user);
  const allVisible = getVisibleLiveClasses(user);
  const scopedList = recordedOnly ? allVisible.filter((c) => c.isRecordingAvailable || c.adminStatus === 'completed') : allVisible;

  const [query, setQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalSourceType, setOriginalSourceType] = useState<PlaybackSourceType | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LiveClass | null>(null);
  const [parseResult, setParseResult] = useState<ParsedYouTubeUrl | null>(null);
  const [ytMetadata, setYtMetadata] = useState<YouTubeVideoMetadata | null>(null);
  const [ytPlayerDiag, setYtPlayerDiag] = useState<YouTubePlayerDiagnostic | null>(null);
  const [ytValidateTrigger, setYtValidateTrigger] = useState(0);
  const [ytPreviewActive, setYtPreviewActive] = useState(false);
  const [ytLifecycle, setYtLifecycle] = useState<YouTubeLiveLifecycle>('unknown');
  const [wlResult, setWlResult] = useState<WhiteLabelDetectionResult | null>(null);
  const [checkingApi, setCheckingApi] = useState(false);

  const initialBatchId = batches[0]?.id ?? 'batch-a';
  const [form, setForm] = useState<ClassFormState>({
    title: '',
    description: '',
    batchId: initialBatchId,
    subjectId: 'sub-hist',
    chapterId: '',
    facultyId: user?.role === 'faculty' ? user.id : db.users.find((u) => u.role === 'faculty')?.id ?? '',
    scheduledStartLocal: DEFAULT_START(),
    durationMinutes: 0,
    sourceMode: 'white_label',
    wlEngineMode: 'auto',
    youtubeUrl: '',
    wlLibraryId: '',
    wlVideoId: '',
    wlCustomerCode: '',
    wlPlaybackUrl: '',
    wlIsLiveStream: false,
    adminStatus: recordedOnly ? 'completed' : 'scheduled',
    isPublished: true,
    isRecordingAvailable: recordedOnly,
    attachedMaterialIds: [],
    classNotes: '',
    simulateUnavailable: false,
  });

  const filtered = useMemo(() => {
    return scopedList.filter((cls) => {
      if (batchFilter !== 'All' && cls.batchId !== batchFilter) return false;
      if (statusFilter !== 'All' && cls.adminStatus !== statusFilter) return false;
      const q = query.trim().toLowerCase();
      return !q || cls.title.toLowerCase().includes(q) || cls.youtubeVideoId.toLowerCase().includes(q);
    });
  }, [scopedList, batchFilter, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const batchSubjects = useMemo(() => {
    const ids = db.batchSubjects.filter((bs) => bs.batchId === form.batchId).map((bs) => bs.subjectId);
    return db.subjects.filter((s) => ids.includes(s.id));
  }, [db.batchSubjects, db.subjects, form.batchId]);

  const chapterOptions = useMemo(
    () => getVisibleChapters(user, form.batchId, form.subjectId),
    [getVisibleChapters, user, form.batchId, form.subjectId]
  );

  const materialOptions = useMemo(
    () => db.materials.filter((m) => m.batchId === form.batchId && m.subjectId === form.subjectId),
    [db.materials, form.batchId, form.subjectId]
  );

  const facultyList = db.users.filter((u) => u.role === 'faculty' || u.role === 'super_admin');

  const openCreateModal = () => {
    setEditingId(null);
    setOriginalSourceType(null);
    setParseResult(null);
    setYtMetadata(null);
    setYtPlayerDiag(null);
    setYtPreviewActive(false);
    setYtLifecycle('unknown');
    setWlResult(null);
    const defaultBatch = batches[0]?.id ?? 'batch-a';
    const firstSub = db.batchSubjects.find((bs) => bs.batchId === defaultBatch)?.subjectId ?? db.subjects[0]?.id ?? '';
    const firstCh = db.chapters.find((c) => c.batchId === defaultBatch && c.subjectId === firstSub)?.id ?? '';
    setForm({
      title: '',
      description: '',
      batchId: defaultBatch,
      subjectId: firstSub,
      chapterId: firstCh,
      facultyId: user?.role === 'faculty' ? user.id : db.users.find((u) => u.role === 'faculty')?.id ?? '',
      scheduledStartLocal: DEFAULT_START(),
      durationMinutes: 0,
      sourceMode: 'white_label',
      wlEngineMode: 'auto',
      youtubeUrl: '',
      wlLibraryId: '',
      wlVideoId: '',
      wlCustomerCode: '',
      wlPlaybackUrl: '',
      wlIsLiveStream: !recordedOnly,
      adminStatus: recordedOnly ? 'completed' : 'scheduled',
      isPublished: true,
      isRecordingAvailable: recordedOnly,
      attachedMaterialIds: [],
      classNotes: '',
      simulateUnavailable: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (cls: LiveClass) => {
    setEditingId(cls.id);
    const sourceType = getPersistedSourceType(cls);
    setOriginalSourceType(sourceType);
    const savedEngineMode: 'auto' | 'bunny_stream' | 'cloudflare_stream' =
      sourceType === 'provider_hosted'
        ? cls.whiteLabelConfig?.engine === 'cloudflare_stream'
          ? 'cloudflare_stream'
          : 'bunny_stream'
        : 'auto';

    if (sourceType !== 'youtube_embed') {
      setParseResult(null);
      setYtMetadata(null);
      setYtPlayerDiag(null);
      setYtPreviewActive(false);
      setYtLifecycle('unknown');
      setWlResult(
        cls.whiteLabelConfig
          ? validateWhiteLabelInput({
              engine: savedEngineMode,
              playbackUrl: cls.whiteLabelConfig.playbackUrl,
              libraryId: cls.whiteLabelConfig.libraryId,
              videoId: cls.whiteLabelConfig.videoId,
              customerCode: cls.whiteLabelConfig.customerCode,
            })
          : { valid: false, error: 'No white-label source URL or provider ID saved yet.' }
      );
    } else {
      const restoredUrl = cls.originalYoutubeUrl ?? cls.youtubeUrl;
      const parsed = parseYouTubeUrl(restoredUrl);
      setParseResult(parsed);
      setYtMetadata(cls.youtubeMetadata ?? null);
      setYtPlayerDiag(null);
      setYtPreviewActive(parsed.valid);
      setYtLifecycle(cls.liveStreamState ?? cls.youtubeMetadata?.liveLifecycle ?? 'unknown');
      setWlResult(null);
    }
    setForm({
      title: cls.title,
      description: cls.description,
      batchId: cls.batchId,
      subjectId: cls.subjectId,
      chapterId: cls.chapterId,
      facultyId: cls.facultyId,
      scheduledStartLocal: new Date(cls.scheduledStartAt).toISOString().slice(0, 16),
      durationMinutes: cls.durationMinutes,
      sourceMode: sourceType === 'youtube_embed' ? 'youtube' : 'white_label',
      wlEngineMode: savedEngineMode,
      youtubeUrl: cls.originalYoutubeUrl ?? cls.youtubeUrl,
      wlLibraryId: cls.whiteLabelConfig?.libraryId ?? '',
      wlVideoId: cls.whiteLabelConfig?.videoId ?? '',
      wlCustomerCode: cls.whiteLabelConfig?.customerCode ?? '',
      wlPlaybackUrl: cls.whiteLabelConfig?.playbackUrl ?? '',
      wlIsLiveStream: Boolean(cls.whiteLabelConfig?.isLiveStream),
      adminStatus: cls.adminStatus,
      isPublished: cls.isPublished,
      isRecordingAvailable: cls.isRecordingAvailable,
      attachedMaterialIds: cls.attachedMaterialIds,
      classNotes: cls.classNotes ?? '',
      simulateUnavailable: Boolean(cls.simulateUnavailable),
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    if (searchParams.get('new')) {
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleYouTubeUrlChange = (val: string) => {
    setForm((prev) => ({ ...prev, youtubeUrl: val }));
    setYtMetadata(null);
    setYtPlayerDiag(null);
    setYtPreviewActive(false);
    if (!val.trim()) {
      setParseResult(null);
      return;
    }
    // Instant local validation ONLY — never calls metadata API while typing
    setParseResult(parseYouTubeUrl(val));
  };

  const handleFetchAndValidate = async (overrideUrl?: string) => {
    const raw = overrideUrl ?? form.youtubeUrl;
    const result = parseYouTubeUrl(raw);
    setParseResult(result);
    setYtPlayerDiag(null);
    if (!result.valid || !result.videoId) {
      setYtMetadata(null);
      setYtPreviewActive(false);
      showToast('Invalid YouTube URL', 'error', result.error);
      return;
    }
    setCheckingApi(true);
    const meta = await fetchYouTubeMetadata(result);
    setCheckingApi(false);
    setYtMetadata(meta);
    setYtPreviewActive(true);
    if (meta.liveStatusVerified) {
      setYtLifecycle(meta.liveLifecycle);
    }
    if (meta.title && !form.title.trim()) {
      setForm((prev) => ({ ...prev, title: meta.title ?? prev.title }));
    }
    if (meta.durationSeconds && meta.durationSeconds > 0) {
      setForm((prev) => ({
        ...prev,
        durationMinutes: Math.max(1, Math.round(meta.durationSeconds! / 60)),
      }));
    }
    showToast(
      meta.metadataStatus === 'loaded' ? 'Metadata fetched' : 'Video ID valid — metadata limited',
      meta.metadataStatus === 'loaded' ? 'success' : 'info',
      meta.metadataStatus === 'loaded'
        ? `Loaded via ${meta.metadataSource === 'youtube_data_api' ? 'YouTube Data API' : 'official oEmbed'}.`
        : 'You can still preview, validate playback, and save this class.'
    );
  };

  const handleValidateYouTubePlayback = () => {
    const result = parseYouTubeUrl(form.youtubeUrl);
    setParseResult(result);
    if (!result.valid || !result.videoId) {
      showToast('Invalid YouTube URL', 'error', result.error);
      return;
    }
    setYtPreviewActive(true);
    setYtValidateTrigger((c) => c + 1);
    showToast('Validating YouTube playback…', 'info', 'Checking official embed initialization and error events.');
  };

  const handleValidateWhiteLabel = () => {
    const res = validateWhiteLabelInput({
      engine: form.wlEngineMode,
      libraryId: form.wlLibraryId,
      videoId: form.wlVideoId,
      customerCode: form.wlCustomerCode,
      playbackUrl: form.wlPlaybackUrl,
    });
    setWlResult(res);
    if (!res.valid) {
      if (res.isYouTubeUrl) {
        showToast(
          'YouTube link detected',
          'error',
          'Click "Switch to YouTube Link" or configure an authorized white-label source.'
        );
      } else {
        showToast('Invalid white-label source', 'error', res.error);
      }
      return;
    }
    showToast('White-label source validated', 'success', res.summary);
  };

  const handleSwitchToYouTubeFromWarning = async () => {
    const targetUrl = wlResult?.youtubeUrl ?? form.wlPlaybackUrl;
    setForm((prev) => ({
      ...prev,
      sourceMode: 'youtube',
      youtubeUrl: targetUrl,
      wlPlaybackUrl: '',
    }));
    setWlResult(null);
    await handleFetchAndValidate(targetUrl);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.title.trim()) {
      showToast('Class title is required', 'error');
      return;
    }
    if (!form.chapterId) {
      showToast('Select a chapter for this class', 'error');
      return;
    }

    const startDate = new Date(form.scheduledStartLocal);
    const endDate = new Date(startDate.getTime() + (form.durationMinutes || 60) * 60_000);

    let payload: Omit<LiveClass, 'id' | 'createdAt' | 'updatedAt'>;

    if (form.sourceMode === 'white_label') {
      const validatedWl = validateWhiteLabelInput({
        engine: form.wlEngineMode,
        libraryId: form.wlLibraryId,
        videoId: form.wlVideoId,
        customerCode: form.wlCustomerCode,
        playbackUrl: form.wlPlaybackUrl,
      });
      if (!validatedWl.valid || !validatedWl.detectedSourceType || !validatedWl.detectedEngine) {
        setWlResult(validatedWl);
        showToast(
          validatedWl.isYouTubeUrl ? 'YouTube link detected in White-Label mode' : 'Validate white-label config first',
          'error',
          validatedWl.error
        );
        return;
      }
      const wlConfig = {
        engine: validatedWl.detectedEngine,
        libraryId: form.wlEngineMode === 'bunny_stream' ? form.wlLibraryId.trim() || undefined : undefined,
        videoId: form.wlEngineMode !== 'auto' ? form.wlVideoId.trim() || undefined : undefined,
        customerCode: form.wlEngineMode === 'cloudflare_stream' ? form.wlCustomerCode.trim() || undefined : undefined,
        playbackUrl: validatedWl.playbackUrl ?? (form.wlPlaybackUrl.trim() || undefined),
        isLiveStream: form.wlIsLiveStream,
      };
      payload = {
        title: form.title.trim(),
        description: form.description.trim() || 'White-label hosted coaching session.',
        batchId: form.batchId,
        subjectId: form.subjectId,
        chapterId: form.chapterId,
        facultyId: form.facultyId,
        playbackSourceType: validatedWl.detectedSourceType,
        videoProvider: 'white_label',
        whiteLabelConfig: wlConfig,
        youtubeUrl: '',
        youtubeVideoId: '',
        scheduledStartAt: startDate.toISOString(),
        scheduledEndAt: endDate.toISOString(),
        adminStatus: form.adminStatus,
        verifiedStreamStatus: 'unverified',
        isPublished: form.isPublished,
        isRecordingAvailable: form.isRecordingAvailable || form.adminStatus === 'completed',
        durationMinutes: Number(form.durationMinutes) || 0,
        attachedMaterialIds: form.attachedMaterialIds,
        classNotes: form.classNotes.trim(),
        simulateUnavailable: form.simulateUnavailable,
        createdBy: user.id,
      };
    } else {
      const validated = parseYouTubeUrl(form.youtubeUrl);
      if (!validated.valid || !validated.videoId || !validated.canonicalUrl) {
        setParseResult(validated);
        showToast('Validate the YouTube URL first', 'error', validated.error);
        return;
      }
      const nextLifecycle: YouTubeLiveLifecycle =
        ytMetadata?.liveStatusVerified ? ytMetadata.liveLifecycle : ytLifecycle;
      payload = {
        title: form.title.trim(),
        description: form.description.trim() || 'YouTube-hosted coaching session.',
        batchId: form.batchId,
        subjectId: form.subjectId,
        chapterId: form.chapterId,
        facultyId: form.facultyId,
        playbackSourceType: 'youtube_embed',
        videoProvider: 'youtube',
        whiteLabelConfig: undefined,
        youtubeUrl: validated.canonicalUrl,
        originalYoutubeUrl: validated.originalUrl,
        youtubeVideoId: validated.videoId,
        youtubeMetadata: ytMetadata ?? undefined,
        liveStreamState: nextLifecycle,
        thumbnailUrl: ytMetadata?.thumbnailUrl,
        scheduledStartAt: startDate.toISOString(),
        scheduledEndAt: endDate.toISOString(),
        adminStatus: form.adminStatus,
        verifiedStreamStatus: metadataToVerificationStatus(ytMetadata ?? undefined),
        statusLastCheckedAt: ytPlayerDiag?.checkedAt ?? ytMetadata?.lastValidatedAt,
        isPublished: form.isPublished,
        isRecordingAvailable: form.isRecordingAvailable || form.adminStatus === 'completed',
        recordingUrl: form.isRecordingAvailable || form.adminStatus === 'completed' ? validated.canonicalUrl : undefined,
        recordingVideoId: form.isRecordingAvailable || form.adminStatus === 'completed' ? validated.videoId : undefined,
        durationMinutes: Number(form.durationMinutes) || 0,
        attachedMaterialIds: form.attachedMaterialIds,
        classNotes: form.classNotes.trim(),
        simulateUnavailable: form.simulateUnavailable,
        createdBy: user.id,
      };
    }

    if (editingId) {
      updateLiveClass(editingId, payload, user);
      showToast('Class updated', 'success', payload.isPublished ? 'Visible only to enrolled batch students.' : 'Saved as unpublished draft.');
    } else {
      createLiveClass(payload, user);
      showToast(
        payload.isPublished ? 'Class published' : 'Draft class saved',
        'success',
        `Assigned exclusively to ${db.batches.find((b) => b.id === form.batchId)?.code}.`
      );
    }
    closeModal();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={recordedOnly ? 'Recorded classes' : 'YouTube Live Class Manager'}
        description={
          recordedOnly
            ? 'Manage completed YouTube-hosted class recordings attached to batches and chapters.'
            : 'Schedule, validate, preview, and publish YouTube live classes to strictly isolated batches and chapters.'
        }
        actions={
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            {recordedOnly ? 'Add recording' : 'Create live class'}
          </Button>
        }
      />

      {/* Transparent YouTube Privacy Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#FEF3C7] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-1 leading-relaxed">
          <p className="font-bold">Important YouTube privacy & verification disclosure</p>
          <p>
            Batch access is strictly enforced inside this LMS, but <strong>unlisted YouTube videos are not private</strong> — anyone with the direct YouTube URL can share or watch them outside the platform. Without a server-side YouTube Data API proxy, live status is shown as <strong>Unverified</strong> and never auto-marked live just because the scheduled time passed.
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <Input
              placeholder="Search title or YouTube video ID…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <div className="md:col-span-4">
            <Select
              value={batchFilter}
              onChange={(e) => {
                setBatchFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by batch"
            >
              <option value="All">All batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
            >
              <option value="All">All statuses</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="live">Live</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="unavailable">Unavailable</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Management Table */}
      {paged.length === 0 ? (
        <EmptyState
          title="No classes match your filters"
          description="Create a YouTube live class and assign it to a batch, subject, and chapter."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" /> Create live class
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-bold">Class & Video ID</th>
                  <th className="px-4 py-3 font-bold">Batch / Chapter</th>
                  <th className="px-4 py-3 font-bold">Faculty</th>
                  <th className="px-4 py-3 font-bold">Schedule (IST)</th>
                  <th className="px-4 py-3 font-bold">Status & Verification</th>
                  <th className="px-4 py-3 font-bold">Visibility</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {paged.map((cls) => {
                  const batch = db.batches.find((b) => b.id === cls.batchId);
                  const subject = db.subjects.find((s) => s.id === cls.subjectId);
                  const chapter = db.chapters.find((c) => c.id === cls.chapterId);
                  const faculty = db.users.find((u) => u.id === cls.facultyId);
                  const src = resolvePlaybackSource(cls);
                  return (
                    <tr key={cls.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5">
                        <p className="max-w-xs font-bold text-[#172554]">{cls.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                          <Badge tone={src.provider === 'white_label' ? 'green' : 'neutral'}>
                            {src.providerLabel}
                          </Badge>
                          <span>
                            {src.provider === 'white_label'
                              ? src.videoId
                                ? `ID: ${src.videoId.slice(0, 8)}…`
                                : 'HLS/MP4 stream'
                              : `YT: ${cls.youtubeVideoId || '—'}`}
                          </span>
                          <span>· Updated {formatRelativeTime(cls.updatedAt)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone="blue">{batch?.code}</Badge>
                        <p className="mt-1 font-medium text-[#334155]">{subject?.name}</p>
                        <p className="text-[11px] text-[#64748B]">{chapter?.title}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#334155]">{faculty?.fullName ?? '—'}</td>
                      <td className="px-4 py-3.5 text-[#334155] tabular-nums">
                        {formatDateTimeIST(cls.scheduledStartAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <ClassStatusBadge status={cls.adminStatus} />
                          <VerificationBadge status={cls.verifiedStreamStatus} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={cls.isPublished ? 'green' : 'neutral'}>
                          {cls.isPublished ? 'Published' : 'Draft / Hidden'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/student/classes/${cls.id}`}
                            title="Preview classroom player"
                            className="rounded-lg p-1.5 text-[#475569] hover:bg-[#EEF2FF] hover:text-[#3156D9]"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            title={cls.isPublished ? 'Unpublish class' : 'Publish class'}
                            onClick={() => {
                              if (!user) return;
                              updateLiveClass(cls.id, { isPublished: !cls.isPublished }, user);
                              showToast(cls.isPublished ? 'Class unpublished' : 'Class published', 'success');
                            }}
                            className="rounded-lg p-1.5 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]"
                          >
                            {cls.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            title="Edit class"
                            onClick={() => openEditModal(cls)}
                            className="rounded-lg p-1.5 text-[#475569] hover:bg-[#EEF2FF] hover:text-[#3156D9]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Delete class"
                            onClick={() => setDeleteTarget(cls)}
                            className="rounded-lg p-1.5 text-[#475569] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs">
              <span className="text-[#64748B]">
                Page {page} of {totalPages} ({filtered.length} records)
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Create / Edit Live Class Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit class & video source' : 'Create live or recorded class'}
        description="Choose between White-Label Video (HLS / MP4 / Bunny / Cloudflare) or a standard YouTube Link."
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {/* Step 1: Simplified 2-Option Video Source Selector */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-4">
            <div>
              <FieldLabel>Video source</FieldLabel>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'white_label',
                      label: 'White-Label Video',
                      desc: 'Authorized HLS (.m3u8), MP4, Bunny Stream, or Cloudflare Stream — zero YouTube branding',
                    },
                    {
                      id: 'youtube',
                      label: 'YouTube Link',
                      desc: 'Standard YouTube URL via the official YouTube embed player',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setForm({ ...form, sourceMode: opt.id });
                      setParseResult(null);
                      setWlResult(null);
                    }}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      form.sourceMode === opt.id
                        ? 'border-[#3156D9] bg-[#EEF2FF]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#172554]">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {form.sourceMode === 'white_label' ? (
              <div className="space-y-3">
                {editingId && originalSourceType === 'youtube_embed' && (
                  <div className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                    <p className="leading-relaxed">
                      <strong>Migration notice:</strong> Switching this tab does <strong>not</strong> convert the existing YouTube video. To migrate this class to white-label hosting, supply an authorized HLS (.m3u8), MP4, or Bunny/Cloudflare Stream source. Your existing YouTube link stays preserved until you save a valid white-label source.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#172554]">
                    White-Label Video Hosting
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
                    <input
                      type="checkbox"
                      checked={form.wlIsLiveStream}
                      onChange={(e) => setForm({ ...form, wlIsLiveStream: e.target.checked })}
                    />
                    Live broadcast stream (hides seek/speed)
                  </label>
                </div>

                <div>
                  <FieldLabel>Hosting engine</FieldLabel>
                  <Select
                    value={form.wlEngineMode}
                    onChange={(e) => {
                      setForm({
                        ...form,
                        wlEngineMode: e.target.value as 'auto' | 'bunny_stream' | 'cloudflare_stream',
                      });
                      setWlResult(null);
                    }}
                  >
                    <option value="auto">Direct / Signed HLS (.m3u8) or MP4 URL (auto-detected)</option>
                    <option value="bunny_stream">Bunny Stream (Library ID + Video GUID)</option>
                    <option value="cloudflare_stream">Cloudflare Stream (Customer subdomain + UID)</option>
                  </Select>
                </div>

                {form.wlEngineMode === 'cloudflare_stream' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Customer subdomain</FieldLabel>
                      <Input
                        placeholder="customer-abc123.cloudflarestream.com"
                        value={form.wlCustomerCode}
                        onChange={(e) => setForm({ ...form, wlCustomerCode: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel>Video or Live Input UID (32 hex chars)</FieldLabel>
                      <Input
                        placeholder="32-character Cloudflare Stream UID"
                        value={form.wlVideoId}
                        onChange={(e) => setForm({ ...form, wlVideoId: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {form.wlEngineMode === 'bunny_stream' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel>Bunny Library ID (numeric)</FieldLabel>
                      <Input
                        placeholder="e.g. 123456"
                        value={form.wlLibraryId}
                        onChange={(e) => setForm({ ...form, wlLibraryId: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel>Bunny Video GUID</FieldLabel>
                      <Input
                        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                        value={form.wlVideoId}
                        onChange={(e) => setForm({ ...form, wlVideoId: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <FieldLabel>
                    {form.wlEngineMode === 'auto'
                      ? 'Authorized HLS (.m3u8) or MP4 (.mp4) Playback URL'
                      : 'Optional signed HLS (.m3u8) or MP4 override URL'}
                  </FieldLabel>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      placeholder={
                        form.wlEngineMode === 'auto'
                          ? 'https://cdn.example.com/lecture.m3u8?token=… or lecture.mp4'
                          : 'https://cdn.example.com/lecture.m3u8'
                      }
                      value={form.wlPlaybackUrl}
                      onChange={(e) => setForm({ ...form, wlPlaybackUrl: e.target.value })}
                    />
                    <Button type="button" variant="navy" onClick={handleValidateWhiteLabel}>
                      <CheckCircle2 className="h-4 w-4" />
                      Validate & Preview
                    </Button>
                  </div>
                  {form.wlEngineMode === 'auto' && (
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-[#64748B]">
                      <span>Quick test stream:</span>
                      <button
                        type="button"
                        className="font-semibold text-[#3156D9] underline"
                        onClick={() =>
                          setForm({
                            ...form,
                            wlPlaybackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
                            wlIsLiveStream: false,
                          })
                        }
                      >
                        Mux Public HLS Demo (.m3u8)
                      </button>
                    </div>
                  )}
                </div>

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
                  <div role="alert" className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                    {wlResult.error}
                  </div>
                )}

                {wlResult && wlResult.valid && wlResult.detectedSourceType && wlResult.detectedEngine && (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#166534]">
                      {wlResult.summary}
                    </div>
                    <ClassroomPlayer
                      title={form.title || 'White-label preview'}
                      source={{
                        sourceType: wlResult.detectedSourceType,
                        provider: 'white_label',
                        providerLabel: getPlaybackSourceLabel(wlResult.detectedSourceType, wlResult.detectedEngine),
                        engine: wlResult.detectedEngine,
                        classification: form.wlIsLiveStream ? 'live' : 'recorded',
                        playbackUrl: wlResult.playbackUrl,
                        embedUrl: wlResult.embedUrl,
                        capabilities: {
                          customControls: Boolean(wlResult.playbackUrl),
                          seeking: !form.wlIsLiveStream,
                          playbackSpeed: !form.wlIsLiveStream,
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
              <div className="space-y-3">
                <div>
                  <FieldLabel htmlFor="yt-url-input" required>
                    YouTube Live or Video URL (watch?v=, youtu.be/, /live/, /shorts/, /embed/)
                  </FieldLabel>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <Input
                        id="yt-url-input"
                        required
                        placeholder="https://www.youtube.com/watch?v=M7lc1UVf-VE"
                        value={form.youtubeUrl}
                        onChange={(e) => handleYouTubeUrlChange(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    <Button type="button" variant="navy" onClick={() => { void handleFetchAndValidate(); }} disabled={checkingApi}>
                      <RefreshCw className={`h-4 w-4 ${checkingApi ? 'animate-spin' : ''}`} />
                      {checkingApi ? 'Fetching…' : 'Fetch Details'}
                    </Button>
                    {parseResult?.valid && (
                      <Button type="button" variant="outline" onClick={handleValidateYouTubePlayback}>
                        Validate Playback
                      </Button>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#64748B]">
                    <span>Quick sample:</span>
                    <button
                      type="button"
                      className="font-semibold text-[#3156D9] underline"
                      onClick={() => handleYouTubeUrlChange('https://www.youtube.com/watch?v=M7lc1UVf-VE')}
                    >
                      Google IFrame Demo
                    </button>
                    <button
                      type="button"
                      className="font-semibold text-[#3156D9] underline"
                      onClick={() => handleYouTubeUrlChange('https://youtu.be/aqz-KE-bpKQ')}
                    >
                      Short youtu.be link
                    </button>
                    <button
                      type="button"
                      className="font-semibold text-[#DC2626] underline"
                      onClick={() => handleYouTubeUrlChange('https://www.youtube.com/watch?v=xxxxxxxxxxx')}
                    >
                      Unavailable test ID
                    </button>
                  </div>
                </div>

                <p className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#92400E]">
                  Unlisted YouTube links can be embedded when embedding is allowed, but anyone with the link can share them outside the LMS. YouTube branding may remain visible.
                </p>

                {parseResult && !parseResult.valid && (
                  <div role="alert" className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                    <strong className="mr-1.5">[{parseResult.errorCode}]</strong>
                    {parseResult.error}
                  </div>
                )}

                {parseResult && parseResult.valid && parseResult.videoId && (
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534]">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        Parsed Video ID: <code>{parseResult.videoId}</code> ({parseResult.sourceFormat})
                        {parseResult.hasLivePathHint && (
                          <span className="text-[#92400E]">· /live/ hint only</span>
                        )}
                      </span>
                      <VerificationBadge status={metadataToVerificationStatus(ytMetadata ?? undefined)} />
                    </div>
                    {ytPreviewActive && (
                      <YouTubeEmbedPlayer
                        videoId={parseResult.videoId}
                        title={form.title || ytMetadata?.title || 'YouTube preview'}
                        liveLifecycle={ytLifecycle}
                        scheduledStartAt={form.scheduledStartLocal ? new Date(form.scheduledStartLocal).toISOString() : undefined}
                        hasLivePathHint={parseResult.hasLivePathHint}
                        startSeconds={parseResult.startSeconds}
                        validateTrigger={ytValidateTrigger}
                        unavailable={form.simulateUnavailable}
                        onDurationDetected={(sec) => {
                          if (sec > 0) {
                            setForm((prev) => ({
                              ...prev,
                              durationMinutes: Math.max(1, Math.round(sec / 60)),
                            }));
                          }
                        }}
                        onDiagnosticChange={setYtPlayerDiag}
                        compact
                      />
                    )}
                    <YouTubeDiagnosticsPanel
                      videoId={parseResult.videoId}
                      originalUrl={parseResult.originalUrl}
                      metadata={ytMetadata}
                      playerDiagnostic={ytPlayerDiag}
                      liveLifecycle={ytLifecycle}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Metadata & Hierarchy Assignment */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FieldLabel required>Class title</FieldLabel>
              <Input
                required
                placeholder="e.g. Ancient History Live — Harappan Town Planning"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <FieldLabel required>Assign to batch</FieldLabel>
              <Select
                value={form.batchId}
                onChange={(e) => {
                  const nextBatch = e.target.value;
                  const nextSub = db.batchSubjects.find((bs) => bs.batchId === nextBatch)?.subjectId ?? db.subjects[0]?.id ?? '';
                  const nextCh = db.chapters.find((c) => c.batchId === nextBatch && c.subjectId === nextSub)?.id ?? '';
                  setForm({ ...form, batchId: nextBatch, subjectId: nextSub, chapterId: nextCh, attachedMaterialIds: [] });
                }}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel required>Subject</FieldLabel>
              <Select
                value={form.subjectId}
                onChange={(e) => {
                  const nextSub = e.target.value;
                  const nextCh = db.chapters.find((c) => c.batchId === form.batchId && c.subjectId === nextSub)?.id ?? '';
                  setForm({ ...form, subjectId: nextSub, chapterId: nextCh, attachedMaterialIds: [] });
                }}
              >
                {batchSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel required>Chapter</FieldLabel>
              <Select
                required
                value={form.chapterId}
                onChange={(e) => setForm({ ...form, chapterId: e.target.value })}
              >
                <option value="">Select chapter…</option>
                {chapterOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel required>Faculty</FieldLabel>
              <Select
                value={form.facultyId}
                onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
              >
                {facultyList.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.fullName}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel required>Scheduled start (Asia/Kolkata)</FieldLabel>
              <Input
                type="datetime-local"
                required
                value={form.scheduledStartLocal}
                onChange={(e) => setForm({ ...form, scheduledStartLocal: e.target.value })}
              />
            </div>

            <div>
              <FieldLabel>Duration</FieldLabel>
              <div className="flex h-10 items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#475569]">
                Auto-detected from video player
              </div>
            </div>

            <div>
              <FieldLabel>Admin-managed class status</FieldLabel>
              <Select
                value={form.adminStatus}
                onChange={(e) => setForm({ ...form, adminStatus: e.target.value as AdminClassStatus })}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="live">Live</option>
                <option value="completed">Completed (Recording)</option>
                <option value="cancelled">Cancelled</option>
                <option value="unavailable">Unavailable</option>
              </Select>
            </div>

            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#172554]">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                  className="h-4 w-4 rounded border-[#CBD5E1] text-[#3156D9]"
                />
                Publish to enrolled batch students
              </label>
              <label className="flex items-center gap-2 text-xs text-[#475569]">
                <input
                  type="checkbox"
                  checked={form.isRecordingAvailable}
                  onChange={(e) => setForm({ ...form, isRecordingAvailable: e.target.checked })}
                  className="h-4 w-4 rounded border-[#CBD5E1] text-[#3156D9]"
                />
                Mark recording available
              </label>
            </div>

            <div className="sm:col-span-2">
              <FieldLabel>Description</FieldLabel>
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Topics covered in this session…"
              />
            </div>

            <div className="sm:col-span-2">
              <FieldLabel>Attach PDF materials (same batch & subject)</FieldLabel>
              {materialOptions.length === 0 ? (
                <p className="text-xs text-[#64748B]">No materials found for this batch/subject pair yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {materialOptions.map((m) => {
                    const checked = form.attachedMaterialIds.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                          checked
                            ? 'border-[#3156D9] bg-[#EEF2FF] font-semibold text-[#3156D9]'
                            : 'border-[#E2E8F0] bg-white text-[#475569]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setForm({
                              ...form,
                              attachedMaterialIds: checked
                                ? form.attachedMaterialIds.filter((id) => id !== m.id)
                                : [...form.attachedMaterialIds, m.id],
                            })
                          }
                          className="h-3.5 w-3.5"
                        />
                        {m.title}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingId ? 'Save changes' : form.isPublished ? 'Confirm & publish class' : 'Save as draft'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget && user) {
            deleteLiveClass(deleteTarget.id, user);
            showToast('Class deleted', 'success');
          }
        }}
        title="Delete live class?"
        description={`This permanently removes "${deleteTarget?.title}" from the demo schedule.`}
        confirmLabel="Delete class"
      />
    </div>
  );
};
