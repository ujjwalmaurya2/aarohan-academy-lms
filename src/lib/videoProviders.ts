import type {
  LiveClass,
  PlaybackCapabilities,
  PlaybackSource,
  PlaybackSourceType,
  WhiteLabelEngine,
  WhiteLabelSourceConfig,
} from '../types/lms';
import { buildYouTubeEmbedUrl, parseYouTubeUrl } from './youtube';

const BUNNY_GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUNNY_LIBRARY_REGEX = /^\d{3,12}$/;
const CF_UID_REGEX = /^[0-9a-f]{32}$/i;
const CF_SUBDOMAIN_REGEX = /^customer-[a-z0-9-]+\.cloudflarestream\.com$/i;

export interface ProviderValidationResult {
  valid: boolean;
  error?: string;
  embedUrl?: string;
  playbackUrl?: string;
  summary?: string;
}

export const YOUTUBE_CAPABILITIES: PlaybackCapabilities = {
  customControls: false,
  seeking: true,
  playbackSpeed: true,
  volumeControl: true,
  fullscreen: true,
  nativeBrandingRemoved: false,
  supportsSignedTokens: false,
  supportsLiveStreaming: true,
};

export const DIRECT_MEDIA_CAPABILITIES = (isLive: boolean): PlaybackCapabilities => ({
  customControls: true,
  seeking: !isLive,
  playbackSpeed: !isLive,
  volumeControl: true,
  fullscreen: true,
  nativeBrandingRemoved: true,
  supportsSignedTokens: true,
  supportsLiveStreaming: true,
});

export const IFRAME_WL_CAPABILITIES: PlaybackCapabilities = {
  customControls: false,
  seeking: true,
  playbackSpeed: true,
  volumeControl: true,
  fullscreen: true,
  nativeBrandingRemoved: true,
  supportsSignedTokens: true,
  supportsLiveStreaming: true,
};

export function isYouTubeHostname(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase();
    return (
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtu.be' ||
      host.endsWith('.youtu.be') ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com')
    );
  } catch {
    return false;
  }
}

export function getPlaybackSourceLabel(sourceType: PlaybackSourceType, engine?: WhiteLabelEngine): string {
  switch (sourceType) {
    case 'youtube_embed':
      return 'YouTube Embed';
    case 'white_label_hls':
      return 'White-Label HLS';
    case 'white_label_mp4':
      return 'White-Label MP4';
    case 'provider_hosted':
      if (engine === 'bunny_stream') return 'Bunny Stream';
      if (engine === 'cloudflare_stream') return 'Cloudflare Stream';
      return 'Provider Hosted';
  }
}

/**
 * Normalizes a persisted or legacy LiveClass record's authoritative PlaybackSourceType.
 * Never switches a white-label class to YouTube.
 */
export function getPersistedSourceType(cls: LiveClass): PlaybackSourceType {
  if (
    cls.playbackSourceType === 'youtube_embed' ||
    cls.playbackSourceType === 'white_label_hls' ||
    cls.playbackSourceType === 'white_label_mp4' ||
    cls.playbackSourceType === 'provider_hosted'
  ) {
    return cls.playbackSourceType;
  }
  if (cls.videoProvider === 'white_label') {
    const engine = cls.whiteLabelConfig?.engine;
    if (engine === 'bunny_stream' || engine === 'cloudflare_stream') return 'provider_hosted';
    if (engine === 'direct_mp4') return 'white_label_mp4';
    const url = cls.whiteLabelConfig?.playbackUrl ?? '';
    if (/\.(mp4|webm)(\?.*)?$/i.test(url)) return 'white_label_mp4';
    return 'white_label_hls';
  }
  return 'youtube_embed';
}

export function validateSourceByType(
  sourceType: PlaybackSourceType,
  input: {
    youtubeUrl?: string;
    config?: Partial<WhiteLabelSourceConfig>;
  }
): ProviderValidationResult {
  if (sourceType === 'youtube_embed') {
    const parsed = parseYouTubeUrl(input.youtubeUrl ?? '');
    if (!parsed.valid || !parsed.videoId) {
      return { valid: false, error: parsed.error ?? 'Enter a valid YouTube URL.' };
    }
    return {
      valid: true,
      embedUrl: parsed.embedUrl,
      summary: `Validated official YouTube Embed (ID: ${parsed.videoId}). YouTube branding and controls remain visible per policy.`,
    };
  }

  const config = input.config ?? {};
  const playbackUrl = (config.playbackUrl ?? '').trim();

  if (sourceType === 'white_label_hls') {
    if (!playbackUrl) {
      return {
        valid: false,
        error: 'Enter an authorized HTTPS HLS (.m3u8) manifest URL. To use a YouTube video, explicitly select "YouTube Embed".',
      };
    }
    if (isYouTubeHostname(playbackUrl)) {
      return {
        valid: false,
        error:
          'This is a YouTube-hosted video. Switch to YouTube Link, or configure an authorized white-label media source.',
      };
    }
    let parsed: URL;
    try {
      parsed = new URL(playbackUrl);
    } catch {
      return { valid: false, error: 'Enter a valid HTTPS HLS (.m3u8) URL.' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, error: 'Only https:// (or local http://) HLS URLs are supported.' };
    }
    if (!/\.m3u8$/i.test(parsed.pathname)) {
      return {
        valid: false,
        error: 'HLS playback URL must point to an .m3u8 manifest (query parameters for signed tokens are supported). For MP4 files, paste an .mp4 URL.',
      };
    }
    return {
      valid: true,
      playbackUrl: parsed.toString(),
      summary: 'Validated white-label HLS (.m3u8) stream. Plays natively inside the coaching player with zero iframes or YouTube UI.',
    };
  }

  if (sourceType === 'white_label_mp4') {
    if (!playbackUrl) {
      return {
        valid: false,
        error: 'Enter an authorized HTTPS MP4/WebM video URL. To use a YouTube video, explicitly select "YouTube Embed".',
      };
    }
    if (isYouTubeHostname(playbackUrl)) {
      return {
        valid: false,
        error:
          'This is a YouTube-hosted video. Switch to YouTube Link, or configure an authorized white-label media source.',
      };
    }
    let parsed: URL;
    try {
      parsed = new URL(playbackUrl);
    } catch {
      return { valid: false, error: 'Enter a valid HTTPS MP4/WebM video URL.' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, error: 'Only https:// (or local http://) video URLs are supported.' };
    }
    if (!/\.(mp4|webm|mov)$/i.test(parsed.pathname)) {
      return {
        valid: false,
        error: 'Direct video URL must point to an .mp4, .webm, or .mov file (signed query parameters are supported). For HLS streams, paste an .m3u8 URL.',
      };
    }
    return {
      valid: true,
      playbackUrl: parsed.toString(),
      summary: 'Validated white-label MP4 video. Plays natively via HTML5 <video> with zero iframes or YouTube UI.',
    };
  }

  // provider_hosted (Bunny Stream or Cloudflare Stream)
  const engine: WhiteLabelEngine =
    config.engine === 'cloudflare_stream' ? 'cloudflare_stream' : 'bunny_stream';

  if (playbackUrl) {
    if (isYouTubeHostname(playbackUrl)) {
      return {
        valid: false,
        error:
          'This is a YouTube-hosted video. Switch to YouTube Link, or configure an authorized white-label media source.',
      };
    }
    let parsed: URL;
    try {
      parsed = new URL(playbackUrl);
    } catch {
      return { valid: false, error: 'Enter a valid https:// .m3u8 or .mp4 playback URL.' };
    }
    if (!/\.(m3u8|mp4|webm|mov)$/i.test(parsed.pathname)) {
      return {
        valid: false,
        error: 'Provider playback URL must be an https:// URL pointing to an .m3u8 manifest or .mp4 file (signed query parameters allowed).',
      };
    }
    return {
      valid: true,
      playbackUrl: parsed.toString(),
      summary: `Validated ${engine === 'bunny_stream' ? 'Bunny Stream' : 'Cloudflare Stream'} playback URL.`,
    };
  }

  if (engine === 'bunny_stream') {
    const libraryId = (config.libraryId ?? '').trim();
    const videoId = (config.videoId ?? '').trim();
    if (!libraryId || !BUNNY_LIBRARY_REGEX.test(libraryId)) {
      return {
        valid: false,
        error: 'Enter a valid numeric Bunny Stream Library ID (e.g., 123456) or an authorized HLS/MP4 URL.',
      };
    }
    if (!videoId || !BUNNY_GUID_REGEX.test(videoId)) {
      return {
        valid: false,
        error: 'Enter a valid Bunny Stream Video GUID (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).',
      };
    }
    return {
      valid: true,
      embedUrl: `https://iframe.mediadelivery.net/embed/${encodeURIComponent(libraryId)}/${encodeURIComponent(videoId)}?autoplay=false&loop=false&muted=false&preload=true&responsive=true`,
      summary: `Validated Bunny Stream embed (Library ${libraryId}). Configure referrer lock and token auth in Bunny Dashboard for production.`,
    };
  }

  // Cloudflare Stream
  const videoId = (config.videoId ?? '').trim();
  const customerCode = (config.customerCode ?? '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!customerCode || !CF_SUBDOMAIN_REGEX.test(customerCode)) {
    return {
      valid: false,
      error: 'Enter a valid Cloudflare customer subdomain (e.g., customer-abc123.cloudflarestream.com).',
    };
  }
  if (!videoId || !CF_UID_REGEX.test(videoId)) {
    return {
      valid: false,
      error: 'Enter a valid 32-character hexadecimal Cloudflare Stream Video or Live Input UID.',
    };
  }
  return {
    valid: true,
    playbackUrl: `https://${customerCode}/${encodeURIComponent(videoId)}/manifest/video.m3u8`,
    embedUrl: `https://${customerCode}/${encodeURIComponent(videoId)}/iframe`,
    summary: `Validated Cloudflare Stream UID (${videoId.slice(0, 8)}…) on ${customerCode}.`,
  };
}

export interface WhiteLabelDetectionResult extends ProviderValidationResult {
  detectedSourceType?: Exclude<PlaybackSourceType, 'youtube_embed'>;
  detectedEngine?: WhiteLabelEngine;
  isYouTubeUrl?: boolean;
  youtubeUrl?: string;
}

/**
 * Simple 2-option helper for Admin "White-Label Video" mode:
 * - Detects YouTube URLs explicitly WITHOUT silently switching modes.
 * - Auto-classifies authorized signed/plain .m3u8 -> `white_label_hls`.
 * - Auto-classifies authorized signed/plain .mp4/.webm/.mov -> `white_label_mp4`.
 * - Validates Bunny Stream / Cloudflare Stream credentials -> `provider_hosted`.
 */
export function validateWhiteLabelInput(input: {
  engine: 'auto' | 'bunny_stream' | 'cloudflare_stream';
  playbackUrl?: string;
  libraryId?: string;
  videoId?: string;
  customerCode?: string;
}): WhiteLabelDetectionResult {
  const url = (input.playbackUrl ?? '').trim();

  if (url && isYouTubeHostname(url)) {
    return {
      valid: false,
      isYouTubeUrl: true,
      youtubeUrl: url,
      error:
        'This is a YouTube-hosted video. Switch to YouTube Link, or configure an authorized white-label media source.',
    };
  }

  if (input.engine === 'bunny_stream' || input.engine === 'cloudflare_stream') {
    const res = validateSourceByType('provider_hosted', {
      config: {
        engine: input.engine,
        playbackUrl: url || undefined,
        libraryId: input.libraryId,
        videoId: input.videoId,
        customerCode: input.customerCode,
      },
    });
    return {
      ...res,
      detectedSourceType: 'provider_hosted',
      detectedEngine: input.engine,
    };
  }

  // Auto-detect HLS (.m3u8) vs MP4 (.mp4/.webm/.mov), including signed URLs with query parameters
  if (!url) {
    return {
      valid: false,
      error: 'Paste an authorized HLS (.m3u8) or MP4 (.mp4) playback URL, or choose Bunny / Cloudflare Stream.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return {
      valid: false,
      error: 'Enter a valid HTTPS URL ending in .m3u8 (HLS) or .mp4 (signed query parameters are supported).',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, error: 'Only https:// (or local http://) media URLs are supported.' };
  }

  if (/\.m3u8$/i.test(parsed.pathname)) {
    const res = validateSourceByType('white_label_hls', { config: { playbackUrl: url } });
    return { ...res, detectedSourceType: 'white_label_hls', detectedEngine: 'direct_hls' };
  }

  if (/\.(mp4|webm|mov)$/i.test(parsed.pathname)) {
    const res = validateSourceByType('white_label_mp4', { config: { playbackUrl: url } });
    return { ...res, detectedSourceType: 'white_label_mp4', detectedEngine: 'direct_mp4' };
  }

  return {
    valid: false,
    error:
      'URL path must point to an authorized .m3u8 (HLS) manifest or .mp4/.webm/.mov video file (query parameters for signed URLs are supported).',
  };
}

/** Backwards-compatible wrapper used by legacy tests/callers */
export function validateWhiteLabelConfig(config: Partial<WhiteLabelSourceConfig>): ProviderValidationResult {
  if (config.engine === 'bunny_stream' || config.engine === 'cloudflare_stream') {
    return validateSourceByType('provider_hosted', { config });
  }
  if (config.engine === 'direct_mp4' || /\.(mp4|webm|mov)(\?.*)?$/i.test(config.playbackUrl ?? '')) {
    return validateSourceByType('white_label_mp4', { config });
  }
  return validateSourceByType('white_label_hls', { config });
}

/**
 * Resolves a persisted LiveClass record strictly by its explicit playbackSourceType.
 * NEVER silently falls back from a white-label source to YouTube!
 */
export function resolvePlaybackSource(cls: LiveClass): PlaybackSource {
  const sourceType = getPersistedSourceType(cls);
  const classification: 'live' | 'recorded' = cls.adminStatus === 'live' ? 'live' : 'recorded';

  if (sourceType !== 'youtube_embed') {
    const cfg = cls.whiteLabelConfig;
    const engine: WhiteLabelEngine =
      cfg?.engine ??
      (sourceType === 'white_label_mp4'
        ? 'direct_mp4'
        : sourceType === 'provider_hosted'
          ? 'bunny_stream'
          : 'direct_hls');

    const providerLabel = getPlaybackSourceLabel(sourceType, engine);

    if (!cfg) {
      return {
        sourceType,
        provider: 'white_label',
        providerLabel,
        engine,
        classification,
        capabilities: DIRECT_MEDIA_CAPABILITIES(classification === 'live'),
        valid: false,
        validationError:
          `This class is configured for ${providerLabel}, but no playback URL or provider video ID is saved yet. Open the Admin Live Class Manager to attach a genuine authorized source.`,
        disclosureNote: '',
      };
    }

    const validation = validateSourceByType(sourceType, { config: cfg });
    const usesNativeVideo = sourceType === 'white_label_hls' || sourceType === 'white_label_mp4' || Boolean(validation.playbackUrl);
    const isLive = Boolean(cfg.isLiveStream || classification === 'live');

    return {
      sourceType,
      provider: 'white_label',
      providerLabel,
      engine,
      classification: cfg.isLiveStream ? 'live' : classification,
      videoId: cfg.videoId,
      playbackUrl: validation.playbackUrl,
      embedUrl: validation.embedUrl,
      thumbnailUrl: cfg.thumbnailUrl ?? cls.thumbnailUrl,
      capabilities: usesNativeVideo ? DIRECT_MEDIA_CAPABILITIES(isLive) : IFRAME_WL_CAPABILITIES,
      valid: validation.valid && !cls.simulateUnavailable && cls.adminStatus !== 'unavailable',
      validationError:
        cls.simulateUnavailable || cls.adminStatus === 'unavailable'
          ? 'This stream is currently marked unavailable by the institute.'
          : validation.error,
      disclosureNote: cfg.requiresSignedToken
        ? 'Tokenized playback requires server-side signing via Supabase Edge Functions in production.'
        : '',
    };
  }

  // Explicit youtube_embed source ONLY
  const rawYt = cls.recordingUrl ?? cls.youtubeUrl;
  const parsedYt = parseYouTubeUrl(rawYt);
  const effectiveVideoId = cls.recordingVideoId ?? parsedYt.videoId ?? cls.youtubeVideoId;
  const validId = Boolean(parsedYt.valid && effectiveVideoId && effectiveVideoId !== '00000000000');

  return {
    sourceType: 'youtube_embed',
    provider: 'youtube',
    providerLabel: 'YouTube Embed',
    engine: 'youtube_iframe',
    classification,
    videoId: effectiveVideoId,
    embedUrl: validId
      ? buildYouTubeEmbedUrl(effectiveVideoId, {
          origin: typeof window !== 'undefined' ? window.location.origin : undefined,
        })
      : undefined,
    thumbnailUrl: cls.thumbnailUrl,
    capabilities: YOUTUBE_CAPABILITIES,
    valid: validId && !cls.simulateUnavailable && cls.adminStatus !== 'unavailable',
    validationError:
      cls.simulateUnavailable || cls.adminStatus === 'unavailable'
        ? 'This YouTube stream is unavailable or embedding is disabled.'
        : parsedYt.error ?? 'No valid YouTube URL is configured for this class.',
    youtubeDisclaimer:
      'This class is hosted on YouTube via the official embed. YouTube controls, title, and branding remain visible per YouTube policy.',
    disclosureNote:
      'This class is hosted on YouTube via the official embed. YouTube controls, title, and branding remain visible per YouTube policy.',
  };
}
