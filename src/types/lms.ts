export type UserRole = 'super_admin' | 'faculty' | 'student';

export type AdminClassStatus =
  | 'draft'
  | 'scheduled'
  | 'live'
  | 'completed'
  | 'cancelled'
  | 'unavailable';

export type YouTubeVerificationStatus =
  | 'unverified'
  | 'verified_live'
  | 'verified_upcoming'
  | 'verified_recorded'
  | 'verified_unavailable';

export type YouTubeLiveLifecycle =
  | 'scheduled'
  | 'waiting'
  | 'live'
  | 'completed'
  | 'unavailable'
  | 'unknown';

export type YouTubeDiagnosticCode =
  | 'malformed_url'
  | 'unsupported_host'
  | 'missing_or_invalid_id'
  | 'video_unavailable_or_deleted'
  | 'video_private'
  | 'embedding_disabled'
  | 'age_or_account_restricted'
  | 'region_restricted'
  | 'scheduled_not_started'
  | 'ended_no_recording'
  | 'network_error'
  | 'api_key_missing'
  | 'api_quota_exceeded'
  | 'metadata_unavailable'
  | 'embed_init_failed'
  | 'player_error'
  | 'autoplay_blocked'
  | 'configuration_error';

export type YouTubeMetadataSource = 'youtube_data_api' | 'oembed' | 'none';
export type YouTubeMetadataStatus = 'loaded' | 'unavailable' | 'missing_api_key' | 'quota_exceeded' | 'error';

export interface YouTubeVideoMetadata {
  originalUrl: string;
  videoId: string;
  sourceProvider: 'youtube';
  sourceType: 'youtube_embed';
  title?: string;
  thumbnailUrl?: string;
  channelName?: string;
  durationSeconds?: number;
  privacyStatus?: 'public' | 'unlisted' | 'private' | 'unknown';
  embeddable?: boolean;
  scheduledStartAt?: string;
  liveLifecycle: YouTubeLiveLifecycle;
  liveStatusVerified: boolean;
  metadataSource: YouTubeMetadataSource;
  metadataStatus: YouTubeMetadataStatus;
  lastValidatedAt?: string;
  lastValidationResult?: 'valid' | 'warning' | 'error' | 'pending';
  errorCode?: YouTubeDiagnosticCode;
  errorMessage?: string;
}

export interface YouTubePlayerDiagnostic {
  status: 'idle' | 'initializing' | 'ready' | 'playing' | 'paused' | 'buffering' | 'ended' | 'error';
  errorCode?: number;
  diagnosticCode?: YouTubeDiagnosticCode;
  message?: string;
  suggestedAction?: string;
  checkedAt?: string;
  embedHost?: 'youtube-nocookie.com' | 'youtube.com';
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export type QuestionType = 'single_choice' | 'multiple_choice';

export type PracticeCategory = 'dpp' | 'pyq' | 'topic_mcq' | 'chapter_practice' | 'mock_test' | 'custom_test';

export type MaterialType = 'pdf_notes' | 'worksheet' | 'assignment' | 'syllabus' | 'reference' | 'answer_key';

export interface InstitutionSettings {
  id: string;
  name: string;
  tagline: string;
  agencyAttribution: string;
  timezone: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  primaryColor: string;
  youtubePrivacyNoteAcknowledged: boolean;
  allowStudentSignup: boolean;
  maxUploadSizeMb: number;
  demoBannerVisible: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  passwordDemo?: string;
  fullName: string;
  role: UserRole;
  avatarInitials: string;
  phone?: string;
  bio?: string;
  specialization?: string;
  enrollmentCode?: string;
  joinedAt: string;
  isActive: boolean;
  lastActiveAt: string;
}

export interface Batch {
  id: string;
  code: string;
  name: string;
  description: string;
  examCategory: string;
  session: string;
  feeLabel: string;
  priceInr?: number;
  originalPriceInr?: number;
  validityLabel?: string;
  scheduleSummary: string;
  highlights: string[];
  accentColor: string;
  bannerUrl?: string;
  isPublished: boolean;
  isArchived: boolean;
  leadFacultyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BatchEnrollment {
  id: string;
  batchId: string;
  studentId: string;
  enrolledAt: string;
  status: 'active' | 'paused' | 'completed';
}

export interface FacultyAssignment {
  id: string;
  facultyId: string;
  batchId: string;
  subjectId: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  iconKey: 'landmark' | 'book' | 'calculator' | 'globe' | 'scale' | 'flask' | 'brain' | 'newspaper';
  accentColor: string;
  displayOrder: number;
  isArchived: boolean;
}

export interface BatchSubject {
  id: string;
  batchId: string;
  subjectId: string;
  facultyId?: string;
  displayOrder: number;
}

export interface Chapter {
  id: string;
  batchId: string;
  subjectId: string;
  moduleName: string;
  title: string;
  description: string;
  learningObjectives: string[];
  displayOrder: number;
  isPublished: boolean;
  isArchived: boolean;
  availableFrom?: string;
  createdAt: string;
  updatedAt: string;
}

export type VideoProviderId = 'youtube' | 'white_label';

/**
 * Explicit persisted playback source type stored on every LiveClass record.
 * Never inferred silently from URL heuristics during playback.
 */
export type PlaybackSourceType =
  | 'youtube_embed'
  | 'white_label_hls'
  | 'white_label_mp4'
  | 'provider_hosted';

export type WhiteLabelEngine = 'bunny_stream' | 'cloudflare_stream' | 'direct_hls' | 'direct_mp4';

export interface PlaybackCapabilities {
  customControls: boolean;
  seeking: boolean;
  playbackSpeed: boolean;
  volumeControl: boolean;
  fullscreen: boolean;
  nativeBrandingRemoved: boolean;
  supportsSignedTokens: boolean;
  supportsLiveStreaming: boolean;
}

export interface WhiteLabelSourceConfig {
  engine: WhiteLabelEngine;
  /** Bunny Stream Library ID (numeric string) */
  libraryId?: string;
  /** Bunny Stream GUID or Cloudflare Stream 32-char UID */
  videoId?: string;
  /** Cloudflare Stream customer subdomain (e.g. customer-abc123.cloudflarestream.com) */
  customerCode?: string;
  /** Documented HLS (.m3u8) or MP4/WebM playback URL (signed URL in production) */
  playbackUrl?: string;
  /** True when the source represents a live broadcast rather than VOD */
  isLiveStream?: boolean;
  /** Optional poster image URL */
  thumbnailUrl?: string;
  /** Optional server-signed token indicator (never stores secret signing key) */
  requiresSignedToken?: boolean;
}

export interface PlaybackSource {
  sourceType: PlaybackSourceType;
  provider: VideoProviderId;
  providerLabel: string;
  engine: 'youtube_iframe' | WhiteLabelEngine;
  classification: 'live' | 'recorded';
  videoId?: string;
  playbackUrl?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  capabilities: PlaybackCapabilities;
  valid: boolean;
  validationError?: string;
  /** Optional notice shown ONLY for youtube_embed sources (never in white-label mode) */
  youtubeDisclaimer?: string;
  /** Optional operational/security note for white-label or provider-hosted mode */
  disclosureNote: string;
}

export interface LiveClass {
  id: string;
  title: string;
  description: string;
  batchId: string;
  subjectId: string;
  chapterId: string;
  facultyId: string;
  /** Authoritative persisted playback source type */
  playbackSourceType?: PlaybackSourceType;
  /** Legacy compatibility field synchronized with playbackSourceType */
  videoProvider?: VideoProviderId;
  whiteLabelConfig?: WhiteLabelSourceConfig;
  youtubeUrl: string;
  /** Original submitted URL preserved verbatim for audit & editing */
  originalYoutubeUrl?: string;
  youtubeVideoId: string;
  /** Optional metadata captured separately from playback */
  youtubeMetadata?: YouTubeVideoMetadata;
  /** Explicit live-stream lifecycle state (never assumed live from /live/ URL alone) */
  liveStreamState?: YouTubeLiveLifecycle;
  thumbnailUrl?: string;
  scheduledStartAt: string;
  scheduledEndAt: string;
  adminStatus: AdminClassStatus;
  verifiedStreamStatus: YouTubeVerificationStatus;
  statusLastCheckedAt?: string;
  isPublished: boolean;
  isRecordingAvailable: boolean;
  durationMinutes: number;
  recordingUrl?: string;
  recordingVideoId?: string;
  attachedMaterialIds: string[];
  classNotes?: string;
  simulateUnavailable?: boolean;
  createdBy: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  materialType: MaterialType;
  batchId: string;
  subjectId: string;
  chapterId?: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  storageMode: 'demo_placeholder' | 'supabase_private';
  storagePath?: string;
  allowDownload: boolean;
  isPublished: boolean;
  uploadedBy: string;
  previewSummary: string[];
  createdAt: string;
  updatedAt: string;
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  batchIds: string[];
  subjectId: string;
  chapterId?: string;
  type: QuestionType;
  prompt: string;
  imageUrl?: string;
  options: QuestionOption[];
  correctOptionIds: string[];
  explanation: string;
  difficulty: DifficultyLevel;
  marks: number;
  negativeMarks: number;
  topicTag: string;
  isPyq: boolean;
  pyqExamName?: string;
  pyqYear?: number;
  pyqSourceNote?: string;
  isPublished: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PracticeSet {
  id: string;
  title: string;
  description: string;
  instructions: string[];
  category: PracticeCategory;
  batchId: string;
  subjectId: string;
  chapterId?: string;
  questionIds: string[];
  durationMinutes: number;
  totalMarks: number;
  negativeMarkingEnabled: boolean;
  assignedDate?: string;
  dueDate?: string;
  resultReleaseAt?: string;
  attachedMaterialId?: string;
  examName?: string;
  examYear?: number;
  isSamplePyq?: boolean;
  isPublished: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttemptAnswer {
  questionId: string;
  selectedOptionIds: string[];
  markedForReview: boolean;
  isCorrect: boolean;
  marksAwarded: number;
}

export interface TestAttempt {
  id: string;
  practiceSetId: string;
  studentId: string;
  batchId: string;
  startedAt: string;
  submittedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  answers: AttemptAnswer[];
  autoSubmitted: boolean;
  scoringSource: 'server_authoritative_demo_adapter' | 'server_edge_function';
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'live_class' | 'notes' | 'dpp' | 'test' | 'schedule' | 'general';
  batchIds: string[]; // empty means all batches (institution-wide)
  authorId: string;
  isPinned: boolean;
  createdAt: string;
  readByUserIds: string[];
}

export interface ResourceProgress {
  id: string;
  userId: string;
  resourceType: 'live_class' | 'material' | 'chapter';
  resourceId: string;
  completed: boolean;
  bookmarked: boolean;
  personalNotes?: string;
  updatedAt: string;
}

export interface InquirySubmission {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  targetBatchId?: string;
  message: string;
  createdAt: string;
  source: 'public_homepage' | 'course_detail';
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface LmsDatabaseState {
  settings: InstitutionSettings;
  users: UserProfile[];
  batches: Batch[];
  enrollments: BatchEnrollment[];
  facultyAssignments: FacultyAssignment[];
  subjects: Subject[];
  batchSubjects: BatchSubject[];
  chapters: Chapter[];
  liveClasses: LiveClass[];
  materials: StudyMaterial[];
  questions: Question[];
  practiceSets: PracticeSet[];
  attempts: TestAttempt[];
  announcements: Announcement[];
  progress: ResourceProgress[];
  inquiries: InquirySubmission[];
  auditLogs: AuditLogEntry[];
}
