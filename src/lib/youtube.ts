import type {
  YouTubeDiagnosticCode,
  YouTubeLiveLifecycle,
  YouTubeMetadataSource,
  YouTubeMetadataStatus,
  YouTubeVerificationStatus,
  YouTubeVideoMetadata,
} from '../types/lms';

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export type YouTubeSourceFormat = 'watch' | 'short' | 'live' | 'embed' | 'shorts';

export interface ParsedYouTubeUrl {
  valid: boolean;
  originalUrl: string;
  videoId?: string;
  /** Canonical watch URL (`https://www.youtube.com/watch?v=ID`) */
  canonicalUrl?: string;
  /** Alias preserved for backwards compatibility */
  normalizedUrl?: string;
  embedUrl?: string;
  sourceFormat?: YouTubeSourceFormat;
  /** True when the submitted path was `/live/` — HINT only, NEVER proof a stream is live */
  hasLivePathHint?: boolean;
  startSeconds?: number;
  errorCode?: YouTubeDiagnosticCode;
  error?: string;
}

/**
 * Safely parses optional YouTube timestamp parameters (`t=90`, `t=1m30s`, `start=45`).
 */
function parseStartSeconds(params: URLSearchParams): number | undefined {
  const raw = params.get('start') ?? params.get('t');
  if (!raw) return undefined;
  if (/^\d+$/.test(raw)) return Number(raw);
  const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!match) return undefined;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  const total = h * 3600 + m * 60 + s;
  return total > 0 ? total : undefined;
}

/**
 * Strictly parses supported YouTube URL formats using `new URL()` hostname validation
 * (never substring regex). Preserves `originalUrl` verbatim for audit and editing.
 *
 * Does NOT claim the video is playable, embeddable, or currently live.
 */
export function parseYouTubeUrl(rawInput: string): ParsedYouTubeUrl {
  const originalUrl = rawInput.trim();
  if (!originalUrl) {
    return {
      valid: false,
      originalUrl,
      errorCode: 'malformed_url',
      error: 'Enter a YouTube URL to validate and preview.',
    };
  }

  // Reject dangerous or non-http schemes immediately (e.g., javascript:, data:, ftp:)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(originalUrl) && !/^https?:\/\//i.test(originalUrl)) {
    return {
      valid: false,
      originalUrl,
      errorCode: 'malformed_url',
      error: 'Only https:// or http:// YouTube URLs are supported.',
    };
  }

  const candidate = /^https?:\/\//i.test(originalUrl) ? originalUrl : `https://${originalUrl}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return {
      valid: false,
      originalUrl,
      errorCode: 'malformed_url',
      error: 'That does not look like a valid URL. Use watch?v=, youtu.be/, /live/, /shorts/, or /embed/.',
    };
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return {
      valid: false,
      originalUrl,
      errorCode: 'malformed_url',
      error: 'Only https:// or http:// YouTube URLs are supported.',
    };
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return {
      valid: false,
      originalUrl,
      errorCode: 'unsupported_host',
      error: `Unsupported hostname "${host}". Paste a legitimate link from youtube.com, youtu.be, or youtube-nocookie.com.`,
    };
  }

  let videoId: string | null = null;
  let sourceFormat: YouTubeSourceFormat | undefined;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const segments = url.pathname.split('/').filter(Boolean);
    if (segments.length >= 1) {
      videoId = segments[0];
      sourceFormat = 'short';
    }
  } else {
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (path === '/watch') {
      videoId = url.searchParams.get('v');
      sourceFormat = 'watch';
    } else if (path.startsWith('/live/')) {
      videoId = path.slice('/live/'.length).split('/')[0] || null;
      sourceFormat = 'live';
    } else if (path.startsWith('/embed/')) {
      videoId = path.slice('/embed/'.length).split('/')[0] || null;
      sourceFormat = 'embed';
    } else if (path.startsWith('/shorts/')) {
      videoId = path.slice('/shorts/'.length).split('/')[0] || null;
      sourceFormat = 'shorts';
    } else {
      return {
        valid: false,
        originalUrl,
        errorCode: 'missing_or_invalid_id',
        error:
          'Unsupported YouTube path. Use youtube.com/watch?v=ID, youtu.be/ID, youtube.com/live/ID, /shorts/ID, or /embed/ID.',
      };
    }
  }

  if (!videoId || !VIDEO_ID_REGEX.test(videoId)) {
    return {
      valid: false,
      originalUrl,
      errorCode: 'missing_or_invalid_id',
      error: 'Could not extract a valid 11-character YouTube video ID from that link.',
    };
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const startSeconds = parseStartSeconds(url.searchParams);
  const embedUrl = buildYouTubeEmbedUrl(videoId, { startSeconds });

  return {
    valid: true,
    originalUrl,
    videoId,
    canonicalUrl,
    normalizedUrl: canonicalUrl,
    embedUrl,
    sourceFormat,
    hasLivePathHint: sourceFormat === 'live',
    startSeconds,
  };
}

/**
 * Builds an official policy-compliant YouTube embed URL.
 * Respects YouTube branding, controls, and attribution requirements.
 */
export function buildYouTubeEmbedUrl(
  videoId: string,
  options?: {
    autoplay?: boolean;
    startSeconds?: number;
    origin?: string;
    host?: 'youtube-nocookie.com' | 'youtube.com';
  }
): string {
  const host = options?.host ?? 'youtube-nocookie.com';
  const params = new URLSearchParams({
    rel: '0',
    playsinline: '1',
    controls: '1',
    fs: '1',
    enablejsapi: '1',
    iv_load_policy: '3',
    autoplay: options?.autoplay ? '1' : '0',
  });
  if (options?.startSeconds && options.startSeconds > 0) {
    params.set('start', String(Math.floor(options.startSeconds)));
  }
  if (options?.origin && /^https?:\/\//i.test(options.origin)) {
    params.set('origin', options.origin);
  }
  return `https://www.${host}/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

export interface MappedYouTubeError {
  errorCode: number;
  diagnosticCode: YouTubeDiagnosticCode;
  message: string;
  suggestedAction: string;
}

/**
 * Maps documented YouTube IFrame Player API `onError` codes to actionable diagnostics.
 * Never claims more certainty than YouTube exposes.
 */
export function mapYouTubePlayerError(
  errorCode: number,
  context?: { scheduledStartAt?: string; hasLivePathHint?: boolean }
): MappedYouTubeError {
  const isFutureSchedule =
    Boolean(context?.scheduledStartAt) && new Date(context!.scheduledStartAt!).getTime() > Date.now();

  switch (errorCode) {
    case 2:
      return {
        errorCode,
        diagnosticCode: 'missing_or_invalid_id',
        message: 'Invalid video parameter (YouTube error 2). The video ID may be malformed.',
        suggestedAction: 'Re-paste the full YouTube URL and verify the 11-character video ID.',
      };
    case 5:
      return {
        errorCode,
        diagnosticCode: 'player_error',
        message: 'HTML5 playback error (YouTube error 5). This browser or network could not play the video stream.',
        suggestedAction: 'Retry playback, check network/ad-blocker extensions, or test in another browser.',
      };
    case 100:
      if (isFutureSchedule) {
        return {
          errorCode,
          diagnosticCode: 'scheduled_not_started',
          message: 'Scheduled live stream is not playable yet (YouTube error 100).',
          suggestedAction: 'Wait until the scheduled start time and re-validate playback.',
        };
      }
      return {
        errorCode,
        diagnosticCode: 'video_unavailable_or_deleted',
        message: 'Video not found, deleted, or set to Private (YouTube error 100). Unlisted videos work if the ID is correct and privacy is Unlisted (not Private).',
        suggestedAction: 'In YouTube Studio, verify the visibility is Unlisted or Public (not Private) and confirm the link has not been deleted.',
      };
    case 101:
    case 150:
      return {
        errorCode,
        diagnosticCode: 'embedding_disabled',
        message: `Embedding is disabled or restricted by the owner (YouTube error ${errorCode}). Age, region, or copyright restrictions can also trigger this code.`,
        suggestedAction: 'In YouTube Studio → Details → Show more → enable "Allow embedding". Verify there are no regional or copyright blocks.',
      };
    case 153:
      return {
        errorCode,
        diagnosticCode: 'configuration_error',
        message: 'Missing referrer or origin configuration (YouTube error 153).',
        suggestedAction: 'Ensure the page sends Referrer-Policy: strict-origin-when-cross-origin, or retry with youtube.com/embed.',
      };
    default:
      return {
        errorCode,
        diagnosticCode: 'player_error',
        message: `YouTube player reported error code ${errorCode}.`,
        suggestedAction: context?.hasLivePathHint
          ? 'Verify the live broadcast is enabled for embedding and currently active (or recording is available).'
          : 'Retry playback or check the video visibility and embed settings in YouTube Studio.',
      };
  }
}

export function getLiveLifecycleLabel(state: YouTubeLiveLifecycle): string {
  switch (state) {
    case 'scheduled':
      return 'Scheduled';
    case 'waiting':
      return 'Waiting to start';
    case 'live':
      return 'Live (verified)';
    case 'completed':
      return 'Completed';
    case 'unavailable':
      return 'Unavailable';
    default:
      return 'Unknown';
  }
}

export function formatCountdown(targetIso: string, nowMs: number = Date.now()): string | null {
  const targetMs = new Date(targetIso).getTime();
  if (!Number.isFinite(targetMs)) return null;
  const diff = targetMs - nowMs;
  if (diff <= 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  return `${mins}m ${secs}s`;
}

export function metadataToVerificationStatus(meta?: YouTubeVideoMetadata): YouTubeVerificationStatus {
  if (!meta || !meta.liveStatusVerified) return 'unverified';
  switch (meta.liveLifecycle) {
    case 'live':
      return 'verified_live';
    case 'scheduled':
    case 'waiting':
      return 'verified_upcoming';
    case 'completed':
      return 'verified_recorded';
    case 'unavailable':
      return 'verified_unavailable';
    default:
      return 'unverified';
  }
}

export interface FetchMetadataOptions {
  proxyUrl?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
}

interface ProxyApiResponse {
  title?: string;
  thumbnailUrl?: string;
  channelName?: string;
  durationSeconds?: number;
  privacyStatus?: 'public' | 'unlisted' | 'private' | 'unknown';
  embeddable?: boolean;
  scheduledStartAt?: string;
  liveLifecycle?: YouTubeLiveLifecycle;
  liveStatusVerified?: boolean;
  errorCode?: YouTubeDiagnosticCode;
  message?: string;
  status?: YouTubeVerificationStatus;
}

/**
 * Fetches YouTube video metadata separately from playback initialization.
 *
 * 1. If a secure server-side proxy (`VITE_YOUTUBE_STATUS_PROXY_URL`) is configured,
 *    queries it for full official YouTube Data API v3 metadata + verified live status.
 * 2. Otherwise falls back to YouTube's official CORS-enabled oEmbed endpoint
 *    (`https://www.youtube.com/oembed`) which works for public AND unlisted embeddable
 *    videos without requiring an API key.
 *
 * Crucial invariants:
 * - Missing metadata is NEVER treated as proof that a video is deleted.
 * - Metadata success does NOT prove playback or embedding will succeed in all browsers.
 * - Live status stays `'unknown'` unless verified by YouTube Data API v3.
 */
export async function fetchYouTubeMetadata(
  parsed: ParsedYouTubeUrl,
  options?: FetchMetadataOptions
): Promise<YouTubeVideoMetadata> {
  const checkedAt = new Date().toISOString();
  const fetchFn = options?.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);

  if (!parsed.valid || !parsed.videoId || !parsed.canonicalUrl) {
    return {
      originalUrl: parsed.originalUrl,
      videoId: parsed.videoId ?? '',
      sourceProvider: 'youtube',
      sourceType: 'youtube_embed',
      liveLifecycle: 'unknown',
      liveStatusVerified: false,
      metadataSource: 'none',
      metadataStatus: 'error',
      lastValidatedAt: checkedAt,
      lastValidationResult: 'error',
      errorCode: parsed.errorCode ?? 'malformed_url',
      errorMessage: parsed.error ?? 'Invalid YouTube URL.',
    };
  }

  const baseMeta = {
    originalUrl: parsed.originalUrl,
    videoId: parsed.videoId,
    sourceProvider: 'youtube' as const,
    sourceType: 'youtube_embed' as const,
    lastValidatedAt: checkedAt,
  };

  if (!fetchFn) {
    return {
      ...baseMeta,
      liveLifecycle: 'unknown',
      liveStatusVerified: false,
      metadataSource: 'none',
      metadataStatus: 'missing_api_key',
      lastValidationResult: 'warning',
      errorCode: 'api_key_missing',
      errorMessage: 'Fetch API is unavailable in this environment. Video ID is valid; continue to preview and playback validation.',
    };
  }

  const proxyUrl =
    options?.proxyUrl ??
    ((typeof import.meta !== 'undefined' && import.meta.env?.VITE_YOUTUBE_STATUS_PROXY_URL) as string | undefined);

  // Path A: Configured server-side YouTube Data API v3 proxy
  if (proxyUrl && proxyUrl.trim()) {
    try {
      const separator = proxyUrl.includes('?') ? '&' : '?';
      const res = await fetchFn(`${proxyUrl}${separator}videoId=${encodeURIComponent(parsed.videoId)}`, {
        signal: options?.signal,
      });

      let body: ProxyApiResponse = {};
      try {
        body = (await res.json()) as ProxyApiResponse;
      } catch {
        body = {};
      }

      if (res.status === 429 || body.errorCode === 'api_quota_exceeded') {
        return {
          ...baseMeta,
          thumbnailUrl: getYouTubeThumbnailUrl(parsed.videoId),
          liveLifecycle: 'unknown',
          liveStatusVerified: false,
          metadataSource: 'youtube_data_api',
          metadataStatus: 'quota_exceeded',
          lastValidationResult: 'warning',
          errorCode: 'api_quota_exceeded',
          errorMessage: body.message ?? 'YouTube Data API quota exceeded. You can still preview and save using the validated video ID.',
        };
      }

      if (res.status === 501 || body.errorCode === 'api_key_missing') {
        // Gracefully fall through to oEmbed below so admins still get title/thumbnail if available
        return fetchViaOEmbed(baseMeta, parsed.canonicalUrl, fetchFn, options?.signal, {
          notePrefix: 'Server YouTube Data API key is not configured.',
          fallbackStatus: 'missing_api_key',
          fallbackCode: 'api_key_missing',
        });
      }

      if (res.status === 404 || body.errorCode === 'video_unavailable_or_deleted') {
        return {
          ...baseMeta,
          liveLifecycle: 'unavailable',
          liveStatusVerified: true,
          metadataSource: 'youtube_data_api',
          metadataStatus: 'unavailable',
          lastValidationResult: 'error',
          errorCode: 'video_unavailable_or_deleted',
          errorMessage:
            body.message ?? 'YouTube Data API reported this video as not found, deleted, or private.',
        };
      }

      if (!res.ok) {
        return {
          ...baseMeta,
          thumbnailUrl: getYouTubeThumbnailUrl(parsed.videoId),
          liveLifecycle: 'unknown',
          liveStatusVerified: false,
          metadataSource: 'youtube_data_api',
          metadataStatus: 'error',
          lastValidationResult: 'warning',
          errorCode: body.errorCode ?? 'metadata_unavailable',
          errorMessage:
            body.message ?? `Metadata endpoint returned HTTP ${res.status}. Live status remains unknown; try playback validation.`,
        };
      }

      const embedDisabled = body.embeddable === false || body.errorCode === 'embedding_disabled';
      const isPrivate = body.privacyStatus === 'private' || body.errorCode === 'video_private';

      return {
        ...baseMeta,
        title: body.title,
        thumbnailUrl: body.thumbnailUrl ?? getYouTubeThumbnailUrl(parsed.videoId),
        channelName: body.channelName,
        durationSeconds: body.durationSeconds,
        privacyStatus: body.privacyStatus ?? 'unknown',
        embeddable: body.embeddable,
        scheduledStartAt: body.scheduledStartAt,
        liveLifecycle: body.liveLifecycle ?? 'unknown',
        liveStatusVerified: Boolean(body.liveStatusVerified ?? true),
        metadataSource: 'youtube_data_api',
        metadataStatus: 'loaded',
        lastValidationResult: isPrivate || embedDisabled ? 'error' : 'valid',
        errorCode: isPrivate ? 'video_private' : embedDisabled ? 'embedding_disabled' : body.errorCode,
        errorMessage: isPrivate
          ? 'This video is set to Private in YouTube Studio. Change it to Unlisted or Public for classroom access.'
          : embedDisabled
            ? 'Embedding is disabled by the video owner in YouTube Studio.'
            : body.message,
      };
    } catch {
      return {
        ...baseMeta,
        thumbnailUrl: getYouTubeThumbnailUrl(parsed.videoId),
        liveLifecycle: 'unknown',
        liveStatusVerified: false,
        metadataSource: 'youtube_data_api',
        metadataStatus: 'error',
        lastValidationResult: 'warning',
        errorCode: 'network_error',
        errorMessage:
          'Network error reaching the metadata proxy. This does NOT mean the video is deleted — live status remains unknown.',
      };
    }
  }

  // Path B: No server API proxy configured — use official CORS-enabled YouTube oEmbed
  return fetchViaOEmbed(baseMeta, parsed.canonicalUrl, fetchFn, options?.signal, {
    notePrefix: 'YouTube Data API proxy is not configured; live-stream status remains Unknown.',
    fallbackStatus: 'missing_api_key',
    fallbackCode: 'api_key_missing',
  });
}

async function fetchViaOEmbed(
  baseMeta: {
    originalUrl: string;
    videoId: string;
    sourceProvider: 'youtube';
    sourceType: 'youtube_embed';
    lastValidatedAt: string;
  },
  canonicalUrl: string,
  fetchFn: typeof fetch,
  signal: AbortSignal | undefined,
  opts: {
    notePrefix: string;
    fallbackStatus: YouTubeMetadataStatus;
    fallbackCode: YouTubeDiagnosticCode;
  }
): Promise<YouTubeVideoMetadata> {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`;
  try {
    const res = await fetchFn(oembedUrl, { signal });
    if (res.ok) {
      const data = (await res.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      return {
        ...baseMeta,
        title: data.title,
        channelName: data.author_name,
        thumbnailUrl: data.thumbnail_url ?? getYouTubeThumbnailUrl(baseMeta.videoId),
        privacyStatus: 'unknown',
        embeddable: true,
        liveLifecycle: 'unknown',
        liveStatusVerified: false,
        metadataSource: 'oembed' as YouTubeMetadataSource,
        metadataStatus: 'loaded',
        lastValidationResult: 'valid',
        errorMessage: `${opts.notePrefix} Title & thumbnail fetched via official YouTube oEmbed. Run "Validate playback" to verify the embed initializes.`,
      };
    }

    if (res.status === 401 || res.status === 403) {
      return {
        ...baseMeta,
        thumbnailUrl: getYouTubeThumbnailUrl(baseMeta.videoId),
        liveLifecycle: 'unknown',
        liveStatusVerified: false,
        metadataSource: 'oembed',
        metadataStatus: 'unavailable',
        lastValidationResult: 'warning',
        errorCode: 'embedding_disabled',
        errorMessage:
          'YouTube oEmbed refused access (HTTP ' +
          res.status +
          '). This commonly means embedding is disabled or the video is Private. You can still test the embed player directly.',
      };
    }

    if (res.status === 404) {
      return {
        ...baseMeta,
        liveLifecycle: 'unknown',
        liveStatusVerified: false,
        metadataSource: 'oembed',
        metadataStatus: 'unavailable',
        lastValidationResult: 'warning',
        errorCode: 'metadata_unavailable',
        errorMessage:
          'Metadata unavailable via oEmbed (HTTP 404). The video may be deleted, Private, or a scheduled stream not yet indexed. Verify visibility in YouTube Studio or run "Validate playback".',
      };
    }

    return {
      ...baseMeta,
      thumbnailUrl: getYouTubeThumbnailUrl(baseMeta.videoId),
      liveLifecycle: 'unknown',
      liveStatusVerified: false,
      metadataSource: 'oembed',
      metadataStatus: 'error',
      lastValidationResult: 'warning',
      errorCode: 'metadata_unavailable',
      errorMessage: `${opts.notePrefix} oEmbed returned HTTP ${res.status}. You may still preview and save with the valid video ID.`,
    };
  } catch {
    return {
      ...baseMeta,
      thumbnailUrl: getYouTubeThumbnailUrl(baseMeta.videoId),
      liveLifecycle: 'unknown',
      liveStatusVerified: false,
      metadataSource: 'none',
      metadataStatus: opts.fallbackStatus,
      lastValidationResult: 'warning',
      errorCode: opts.fallbackCode,
      errorMessage: `${opts.notePrefix} Could not reach YouTube oEmbed from the browser (network/CORS/offline). This does NOT mean the video is deleted.`,
    };
  }
}

export interface VerificationResult {
  status: YouTubeVerificationStatus;
  checkedAt?: string;
  message: string;
  metadata?: YouTubeVideoMetadata;
}

/**
 * Compatibility wrapper returning verification status + full structured metadata.
 */
export async function checkYouTubeStreamStatus(videoId: string): Promise<VerificationResult> {
  const parsed = parseYouTubeUrl(`https://www.youtube.com/watch?v=${videoId}`);
  const meta = await fetchYouTubeMetadata(parsed);
  return {
    status: metadataToVerificationStatus(meta),
    checkedAt: meta.lastValidatedAt,
    message:
      meta.errorMessage ??
      (meta.metadataSource === 'youtube_data_api'
        ? 'Verified via server YouTube Data API proxy.'
        : 'Metadata fetched via official YouTube oEmbed. Live status remains unknown.'),
    metadata: meta,
  };
}

// =============================================================================
// Official YouTube IFrame Player API Loader (singleton, safe cleanup)
// =============================================================================

export interface YTPlayerInstance {
  destroy?: () => void;
  getDuration?: () => number;
  getPlayerState?: () => number;
  playVideo?: () => void;
  pauseVideo?: () => void;
}

export interface YTGlobalNamespace {
  Player: new (
    element: HTMLElement | HTMLIFrameElement,
    config: {
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number; target: YTPlayerInstance }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobalNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobalNamespace | null> | null = null;

/**
 * Loads `https://www.youtube.com/iframe_api` once. Resolves `null` safely if blocked
 * or timed out (never throws unhandled errors).
 */
export function loadYouTubeIframeApi(timeoutMs = 7000): Promise<YTGlobalNamespace | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobalNamespace | null>((resolve) => {
    let settled = false;
    const finish = (yt: YTGlobalNamespace | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(yt);
    };

    const timer = window.setTimeout(() => {
      ytApiPromise = null;
      finish(null);
    }, timeoutMs);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // Ignore previous callback failures
      }
      finish(window.YT?.Player ? window.YT : null);
    };

    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        finish(null);
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}
