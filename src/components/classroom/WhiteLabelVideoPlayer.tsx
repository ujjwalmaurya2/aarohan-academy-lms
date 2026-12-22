import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlaybackSource } from '../../types/lms';
import { cn, formatDurationTimer } from '../../lib/utils';
import { Button } from '../ui';

interface WhiteLabelVideoPlayerProps {
  source: PlaybackSource;
  title: string;
  brandName?: string;
  onDurationDetected?: (seconds: number) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

const IframeWhiteLabelView: React.FC<{ source: PlaybackSource; title: string }> = ({
  source,
  title,
}) => {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#0F172A]">
      <div className="relative aspect-video w-full bg-[#0F172A]">
        {!iframeLoaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0F172A] text-[#CBD5E1]">
            <Loader2 className="h-8 w-8 animate-spin text-[#3156D9]" />
            <span className="text-xs font-medium">Loading {source.providerLabel} player…</span>
          </div>
        )}
        <iframe
          src={source.embedUrl}
          title={title}
          onLoad={() => setIframeLoaded(true)}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
};

interface FullscreenElement extends HTMLDivElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}
interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

const NativeHlsPlayer: React.FC<WhiteLabelVideoPlayerProps> = ({
  source,
  title,
  brandName = 'Aarohan Academy',
  onDurationDetected,
}) => {
  const containerRef = useRef<FullscreenElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isLive = source.classification === 'live';
  const activeFullscreen = isFullscreen || isPseudoFullscreen;

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (activeFullscreen && isPlaying) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3000);
    }
  }, [activeFullscreen, isPlaying]);

  useEffect(() => {
    if (!activeFullscreen || !isPlaying) {
      setControlsVisible(true);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      return;
    }
    revealControls();
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [activeFullscreen, isPlaying, revealControls]);

  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPseudoFullscreen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [isPseudoFullscreen]);

  useEffect(() => {
    const video = videoRef.current;
    const url = source.playbackUrl;
    if (!video || !url) return;

    setHasError(false);
    setErrorMessage(null);
    setIsBuffering(true);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls =
      source.sourceType === 'white_label_hls' || /\.m3u8(\?.*)?$/i.test(url);
    const shouldUseHlsJs =
      isHls && Hls.isSupported() && source.sourceType !== 'white_label_mp4';

    if (shouldUseHlsJs) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: isLive });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => setIsBuffering(false));
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setIsBuffering(false);
          setHasError(true);
          setErrorMessage(
            data.type === Hls.ErrorTypes.NETWORK_ERROR
              ? 'Network error while loading the HLS video stream. Check connectivity or CORS settings.'
              : 'Unable to decode this HLS stream. Verify the .m3u8 manifest URL.'
          );
          hls.destroy();
        }
      });
    } else {
      // Direct MP4/WebM or browser-native HLS (Safari)
      video.src = url;
      video.load();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [source.playbackUrl, source.sourceType, isLive, reloadKey]);

  useEffect(() => {
    const doc = document as FullscreenDocument;
    const onFsChange = () => {
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const togglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    if (video.paused || video.ended) {
      try {
        await video.play();
      } catch {
        setErrorMessage('Browser blocked playback. Click Play again to start.');
      }
    } else {
      video.pause();
    }
    revealControls();
  }, [hasError, revealControls]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video || isLive || !Number.isFinite(duration) || duration <= 0) return;
    const next = Number(e.target.value);
    video.currentTime = next;
    setCurrentTime(next);
    revealControls();
  };

  const skipBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video || isLive || !Number.isFinite(video.duration)) return;
      const next = Math.max(0, Math.min(video.duration, video.currentTime + delta));
      video.currentTime = next;
      setCurrentTime(next);
      revealControls();
    },
    [isLive, revealControls]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && video.volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
    revealControls();
  }, [revealControls]);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const val = Number(e.target.value);
    video.volume = val;
    video.muted = val === 0;
    setVolume(val);
    setIsMuted(val === 0);
    revealControls();
  };

  const handleSpeedChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const video = videoRef.current;
    const rate = Number(e.target.value);
    setPlaybackRate(rate);
    if (video) video.playbackRate = rate;
    revealControls();
  };

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    const doc = document as FullscreenDocument;
    if (!el) return;

    // Exit whichever fullscreen mode is active
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      try {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } catch {
        // ignore
      }
      setIsPseudoFullscreen(false);
      return;
    }

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      return;
    }

    // Try native Fullscreen API first with a short race timeout; fall back seamlessly
    // to CSS fullscreen when embedders/webviews hang or reject requestFullscreen().
    let enteredNative = false;
    try {
      const requestPromise = el.requestFullscreen
        ? el.requestFullscreen()
        : el.webkitRequestFullscreen
          ? Promise.resolve(el.webkitRequestFullscreen())
          : null;
      if (requestPromise) {
        await Promise.race([
          requestPromise,
          new Promise<void>((resolve) => window.setTimeout(resolve, 180)),
        ]);
        enteredNative = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      }
    } catch {
      enteredNative = false;
    }

    if (!enteredNative) {
      setIsPseudoFullscreen(true);
    }
  }, [isPseudoFullscreen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === ' ' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      void togglePlay();
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      void toggleFullscreen();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      skipBy(10);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      skipBy(-10);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      aria-label={`${brandName} classroom video player: ${title}`}
      className={cn(
        'flex flex-col overflow-hidden focus:outline-2 focus:outline-offset-2 focus:outline-[#3156D9]',
        activeFullscreen
          ? 'fixed inset-0 z-[100] h-screen w-screen rounded-none border-0 bg-[#0F172A]'
          : 'relative rounded-xl border border-[#CBD5E1] bg-white fullscreen:h-screen fullscreen:w-screen fullscreen:rounded-none fullscreen:border-0 fullscreen:bg-[#0F172A]'
      )}
    >
      {/* Video Viewport: aspect-video normally, flex-1 full-height in fullscreen */}
      <div
        className={cn(
          'relative w-full bg-[#0F172A]',
          activeFullscreen ? 'min-h-0 flex-1' : 'aspect-video'
        )}
      >
        <video
          ref={videoRef}
          playsInline
          poster={source.thumbnailUrl}
          onClick={() => void togglePlay()}
          onDoubleClick={() => void toggleFullscreen()}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onPlaying={() => setIsBuffering(false)}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            const validDur = Number.isFinite(d) ? d : 0;
            setDuration(validDur);
            if (validDur > 0 && onDurationDetected) {
              onDurationDetected(validDur);
            }
            setIsBuffering(false);
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime);
            if (v.buffered.length > 0) {
              setBufferedEnd(v.buffered.end(v.buffered.length - 1));
            }
          }}
          onError={() => {
            setIsBuffering(false);
            setHasError(true);
            setErrorMessage('The video failed to load. Check the stream URL or try again.');
          }}
          onContextMenu={(e) => e.preventDefault()}
          className="h-full w-full cursor-pointer object-contain"
        />

        {isBuffering && !hasError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0F172A]/40">
            <div className="flex items-center gap-2 rounded-lg bg-[#172554] px-3.5 py-2 text-xs font-semibold text-white">
              <Loader2 className="h-4 w-4 animate-spin text-[#F59E0B]" />
              Buffering…
            </div>
          </div>
        )}

        {!isPlaying && !isBuffering && !hasError && (
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-label="Play lecture"
            className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/25 transition-colors hover:bg-[#0F172A]/35"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-[#3156D9] text-white shadow-lg">
              <Play className="ml-1 h-7 w-7 fill-current" />
            </span>
          </button>
        )}

        {hasError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F172A] px-6 text-center text-white">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[#1E293B] text-[#F59E0B]">
              <VideoOff className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold">Playback failed</p>
            <p className="mt-1 max-w-md text-xs text-[#CBD5E1]">{errorMessage}</p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-4"
              onClick={() => {
                setHasError(false);
                setReloadKey((k) => k + 1);
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry playback
            </Button>
          </div>
        )}
      </div>

      {/* Control Bar: clean light bar below video normally; docked dark solid bar inside fullscreen */}
      <div
        className={cn(
          'z-20 px-3 py-2.5 transition-opacity duration-200 sm:px-4',
          activeFullscreen
            ? 'absolute right-0 bottom-0 left-0 border-t border-white/15 bg-[#172554]/95 text-white'
            : 'border-t border-[#E2E8F0] bg-white text-[#172554]',
          activeFullscreen && !controlsVisible && isPlaying && !hasError
            ? 'pointer-events-none opacity-0'
            : 'opacity-100'
        )}
      >
        {/* Seek Bar */}
        {!isLive && (
          <div className="mb-2 flex items-center gap-2.5">
            <span
              className={cn(
                'w-11 shrink-0 text-right text-[11px] font-semibold tabular-nums',
                activeFullscreen ? 'text-white' : 'text-[#172554]'
              )}
            >
              {formatDurationTimer(currentTime)}
            </span>
            <div className="relative flex flex-1 items-center py-1">
              <div
                className={cn(
                  'h-1.5 w-full overflow-hidden rounded-full',
                  activeFullscreen ? 'bg-white/25' : 'bg-[#E2E8F0]'
                )}
              >
                <div
                  className={cn('h-full', activeFullscreen ? 'bg-white/45' : 'bg-[#CBD5E1]')}
                  style={{ width: `${bufferedPct}%` }}
                />
              </div>
              <div
                className={cn(
                  'pointer-events-none absolute left-0 h-1.5 rounded-full',
                  activeFullscreen ? 'bg-[#F59E0B]' : 'bg-[#3156D9]'
                )}
                style={{ width: `${progressPct}%` }}
              />
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                aria-label="Seek video timeline"
                className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
              />
            </div>
            <span
              className={cn(
                'w-11 shrink-0 text-[11px] font-semibold tabular-nums',
                activeFullscreen ? 'text-white/80' : 'text-[#64748B]'
              )}
            >
              {duration > 0 ? formatDurationTimer(duration) : '--:--'}
            </span>
          </div>
        )}

        {/* Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#3156D9] text-white hover:bg-[#2544B3]"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>

            {!isLive && (
              <>
                <button
                  type="button"
                  onClick={() => skipBy(-10)}
                  aria-label="Rewind 10 seconds"
                  title="Back 10s (ArrowLeft)"
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-lg border',
                    activeFullscreen
                      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                      : 'border-[#E2E8F0] text-[#172554] hover:bg-[#F1F5F9]'
                  )}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => skipBy(10)}
                  aria-label="Forward 10 seconds"
                  title="Forward 10s (ArrowRight)"
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-lg border',
                    activeFullscreen
                      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                      : 'border-[#E2E8F0] text-[#172554] hover:bg-[#F1F5F9]'
                  )}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {isLive && (
              <span className="ml-1 inline-flex items-center gap-1.5 rounded-md bg-[#DC2626] px-2 py-1 text-[11px] font-bold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                LIVE
              </span>
            )}

            <div className="ml-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className={cn(
                  'inline-flex h-8 w-8 items-center justify-center rounded-lg border',
                  activeFullscreen
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                    : 'border-[#E2E8F0] text-[#172554] hover:bg-[#F1F5F9]'
                )}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className={cn('h-4 w-4', activeFullscreen ? 'text-[#FCA5A5]' : 'text-[#DC2626]')} />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                className={cn(
                  'hidden h-1.5 w-20 cursor-pointer sm:block',
                  activeFullscreen ? 'accent-[#F59E0B]' : 'accent-[#3156D9]'
                )}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isLive && (
              <select
                value={playbackRate}
                onChange={handleSpeedChange}
                aria-label="Playback speed"
                className={cn(
                  'h-8 rounded-lg border px-2 text-xs font-semibold tabular-nums focus:outline-none',
                  activeFullscreen
                    ? 'border-white/25 bg-[#0F172A] text-white focus:border-[#F59E0B]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#172554] focus:border-[#3156D9]'
                )}
              >
                {SPEED_OPTIONS.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={activeFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-lg border',
                activeFullscreen
                  ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  : 'border-[#E2E8F0] text-[#172554] hover:bg-[#F1F5F9]'
              )}
            >
              {activeFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WhiteLabelVideoPlayer: React.FC<WhiteLabelVideoPlayerProps> = (props) => {
  const { source, title } = props;
  if (!source.valid) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-[#334155] bg-[#0F172A] px-6 text-center text-white">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-[#1E293B] text-[#F59E0B]">
          <VideoOff className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold">White-label stream not configured or unavailable</h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#CBD5E1]">
          {source.validationError ??
            'Provide an authorized HLS (.m3u8) URL, MP4 video URL, or Bunny/Cloudflare Stream video ID in the Admin Live Class Manager.'}
        </p>
      </div>
    );
  }
  if (
    source.sourceType === 'provider_hosted' &&
    !source.playbackUrl &&
    source.embedUrl
  ) {
    return <IframeWhiteLabelView source={source} title={title} />;
  }
  return <NativeHlsPlayer {...props} />;
};
