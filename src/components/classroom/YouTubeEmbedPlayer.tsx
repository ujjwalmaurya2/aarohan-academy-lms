import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CalendarClock, PlayCircle, RefreshCw, VideoOff } from 'lucide-react';
import {
  buildYouTubeEmbedUrl,
  formatCountdown,
  loadYouTubeIframeApi,
  mapYouTubePlayerError,
  type YTPlayerInstance,
} from '../../lib/youtube';
import type { YouTubeLiveLifecycle, YouTubePlayerDiagnostic } from '../../types/lms';
import { Button } from '../ui';

interface YouTubeEmbedPlayerProps {
  videoId: string;
  title: string;
  unavailable?: boolean;
  isLive?: boolean;
  liveLifecycle?: YouTubeLiveLifecycle;
  scheduledStartAt?: string;
  hasLivePathHint?: boolean;
  startSeconds?: number;
  compact?: boolean;
  /** Incrementing this counter triggers a fresh playback validation/re-init */
  validateTrigger?: number;
  onRetry?: () => void;
  onDurationDetected?: (seconds: number) => void;
  onDiagnosticChange?: (diag: YouTubePlayerDiagnostic) => void;
}

/**
 * Policy-compliant YouTube classroom player backed by the official YouTube IFrame Player API.
 *
 * - Renders an immediate official `<iframe>` (`youtube-nocookie.com` by default, optional
 *   explicit retry with `youtube.com/embed` if error 150/153 occurs).
 * - Attaches `new YT.Player(...)` to listen for real `onReady`, `onStateChange`, `onError`,
 *   and `getDuration()` events.
 * - Never obscures, hides, or removes YouTube-required branding, controls, ads, or links.
 * - Never claims metadata success proves playback will work.
 */
export const YouTubeEmbedPlayer: React.FC<YouTubeEmbedPlayerProps> = ({
  videoId,
  title,
  unavailable = false,
  liveLifecycle = 'unknown',
  scheduledStartAt,
  hasLivePathHint = false,
  startSeconds,
  validateTrigger = 0,
  onRetry,
  onDurationDetected,
  onDiagnosticChange,
}) => {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const iframeId = `yt-player-${reactId}`;

  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [embedHost, setEmbedHost] = useState<'youtube-nocookie.com' | 'youtube.com'>('youtube-nocookie.com');
  const [playerError, setPlayerError] = useState<{
    errorCode?: number;
    message: string;
    suggestedAction: string;
  } | null>(null);
  const [autoplayNotice, setAutoplayNotice] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const onDiagRef = useRef(onDiagnosticChange);
  const onDurRef = useRef(onDurationDetected);

  onDiagRef.current = onDiagnosticChange;
  onDurRef.current = onDurationDetected;

  const isValidId = /^[A-Za-z0-9_-]{11}$/.test(videoId) && videoId !== '00000000000';

  const countdown = useMemo(() => {
    if (!scheduledStartAt) return null;
    if (liveLifecycle !== 'scheduled' && liveLifecycle !== 'waiting') return null;
    return formatCountdown(scheduledStartAt, nowMs);
  }, [scheduledStartAt, liveLifecycle, nowMs]);

  useEffect(() => {
    if (!countdown) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [countdown]);

  const embedUrl = useMemo(() => {
    if (!isValidId) return '';
    return buildYouTubeEmbedUrl(videoId, {
      host: embedHost,
      startSeconds,
      origin: typeof window !== 'undefined' ? window.location.origin : undefined,
    });
  }, [isValidId, videoId, embedHost, startSeconds]);

  // Reset error & trigger reload when parent asks to validate playback
  useEffect(() => {
    if (validateTrigger > 0) {
      setPlayerError(null);
      setAutoplayNotice(false);
      setIframeLoaded(false);
      setReloadKey((k) => k + 1);
    }
  }, [validateTrigger]);

  // Reset state cleanly when videoId changes
  useEffect(() => {
    setPlayerError(null);
    setAutoplayNotice(false);
    setIframeLoaded(false);
  }, [videoId]);

  // Attach official YT.Player API listeners to the existing official iframe
  useEffect(() => {
    if (unavailable || !isValidId || !iframeRef.current) {
      if (!isValidId) {
        onDiagRef.current?.({
          status: 'error',
          diagnosticCode: 'missing_or_invalid_id',
          message: 'No valid 11-character YouTube video ID provided.',
          suggestedAction: 'Paste a supported YouTube URL and extract the video ID first.',
          checkedAt: new Date().toISOString(),
          embedHost,
        });
      }
      return;
    }

    let cancelled = false;
    onDiagRef.current?.({
      status: 'initializing',
      message: `Initializing official YouTube embed (${embedHost})…`,
      checkedAt: new Date().toISOString(),
      embedHost,
    });

    const el = iframeRef.current;

    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled) return;
      if (!YT?.Player) {
        onDiagRef.current?.({
          status: 'ready',
          diagnosticCode: 'embed_init_failed',
          message:
            'Official iframe loaded, but YouTube IFrame JS API script could not be loaded (network or blocker). Playback may still work directly inside the iframe.',
          suggestedAction: 'Try clicking Play inside the video player, or disable content blockers for youtube.com/iframe_api.',
          checkedAt: new Date().toISOString(),
          embedHost,
        });
        return;
      }

      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore teardown issues
      }

      try {
        playerRef.current = new YT.Player(el, {
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const dur = event.target.getDuration?.() ?? 0;
              if (dur > 0) onDurRef.current?.(dur);
              onDiagRef.current?.({
                status: 'ready',
                message: 'Official YouTube player initialized and ready.',
                suggestedAction: 'Click Play in the video viewport to confirm smooth playback.',
                checkedAt: new Date().toISOString(),
                embedHost,
              });
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const S = YT.PlayerState;
              const code = event.data;
              const dur = event.target.getDuration?.() ?? 0;
              if (dur > 0) onDurRef.current?.(dur);

              if (S && code === S.PLAYING) {
                setAutoplayNotice(false);
                onDiagRef.current?.({
                  status: 'playing',
                  message: 'Playback active inside official YouTube player.',
                  checkedAt: new Date().toISOString(),
                  embedHost,
                });
              } else if (S && code === S.PAUSED) {
                onDiagRef.current?.({
                  status: 'paused',
                  message: 'Playback paused.',
                  checkedAt: new Date().toISOString(),
                  embedHost,
                });
              } else if (S && code === S.BUFFERING) {
                onDiagRef.current?.({
                  status: 'buffering',
                  message: 'Buffering stream…',
                  checkedAt: new Date().toISOString(),
                  embedHost,
                });
              } else if (S && code === S.ENDED) {
                onDiagRef.current?.({
                  status: 'ended',
                  message: 'Playback finished.',
                  checkedAt: new Date().toISOString(),
                  embedHost,
                });
              } else if (code === -1) {
                setAutoplayNotice(false);
              }
            },
            onError: (event) => {
              if (cancelled) return;
              const mapped = mapYouTubePlayerError(event.data, {
                scheduledStartAt,
                hasLivePathHint,
              });
              setPlayerError({
                errorCode: mapped.errorCode,
                message: mapped.message,
                suggestedAction: mapped.suggestedAction,
              });
              onDiagRef.current?.({
                status: 'error',
                errorCode: mapped.errorCode,
                diagnosticCode: mapped.diagnosticCode,
                message: mapped.message,
                suggestedAction: mapped.suggestedAction,
                checkedAt: new Date().toISOString(),
                embedHost,
              });
            },
          },
        });
      } catch {
        onDiagRef.current?.({
          status: 'error',
          diagnosticCode: 'embed_init_failed',
          message: 'Could not attach YouTube IFrame Player API listener to the embed.',
          suggestedAction: 'Retry playback validation or reload the page.',
          checkedAt: new Date().toISOString(),
          embedHost,
        });
      }
    });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore teardown issues
      }
      playerRef.current = null;
    };
  }, [unavailable, isValidId, videoId, reloadKey, embedHost, scheduledStartAt, hasLivePathHint]);

  const handleRetry = (nextHost: 'youtube-nocookie.com' | 'youtube.com' = embedHost) => {
    setPlayerError(null);
    setAutoplayNotice(false);
    setIframeLoaded(false);
    setEmbedHost(nextHost);
    setReloadKey((k) => k + 1);
    onRetry?.();
  };

  if (unavailable || !isValidId || playerError) {
    const isScheduledWaiting =
      !isValidId ? false : liveLifecycle === 'scheduled' && Boolean(countdown);

    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-[#334155] bg-[#0F172A] px-6 text-center text-white">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[#1E293B] text-[#F59E0B]">
          {isScheduledWaiting ? <CalendarClock className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
        </div>
        <h3 className="text-base font-bold">
          {isScheduledWaiting
            ? 'Scheduled live class has not started yet'
            : playerError?.errorCode
              ? `YouTube playback error (code ${playerError.errorCode})`
              : 'Video unavailable or embedding disabled'}
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#CBD5E1]">
          {isScheduledWaiting
            ? `Starts in ${countdown}. This stream is scheduled — wait until broadcast begins, then retry playback.`
            : playerError?.message ??
              'This class video cannot be played right now. It may be private, deleted, not started yet, or have embedding disabled in YouTube Studio.'}
        </p>
        {playerError?.suggestedAction && !isScheduledWaiting && (
          <p className="mt-2 max-w-md rounded-lg border border-[#334155] bg-[#1E293B] px-3 py-1.5 text-[11px] text-[#E2E8F0]">
            {playerError.suggestedAction}
          </p>
        )}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => handleRetry(embedHost)}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry playback
          </Button>
          {embedHost === 'youtube-nocookie.com' && isValidId && (
            <Button
              size="sm"
              variant="outline"
              className="border-white/25 bg-[#1E293B] text-white hover:bg-[#334155]"
              onClick={() => handleRetry('youtube.com')}
            >
              Retry with youtube.com/embed
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A]">
      {liveLifecycle === 'scheduled' && countdown && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] bg-[#1E293B] px-4 py-2 text-xs text-white">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CalendarClock className="h-3.5 w-3.5 text-[#F59E0B]" />
            Scheduled live stream · Starts in <strong className="tabular-nums text-[#FDE68A]">{countdown}</strong>
          </span>
          <span className="text-[11px] text-[#CBD5E1]">Not started yet</span>
        </div>
      )}
      <div className="relative aspect-video w-full bg-[#0F172A]">
        {!iframeLoaded && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0F172A] text-[#CBD5E1]">
            <PlayCircle className="h-10 w-10 text-[#3156D9]" />
            <span className="text-xs font-medium">Loading official YouTube player…</span>
          </div>
        )}
        <iframe
          ref={iframeRef}
          id={iframeId}
          key={`${videoId}-${embedHost}-${reloadKey}`}
          src={embedUrl}
          title={title}
          onLoad={() => setIframeLoaded(true)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
      {autoplayNotice && (
        <div className="border-t border-[#334155] bg-[#1E293B] px-4 py-2 text-[11px] text-[#E2E8F0]">
          Browser autoplay was blocked. Click Play directly inside the YouTube player to begin watching.
        </div>
      )}
    </div>
  );
};
