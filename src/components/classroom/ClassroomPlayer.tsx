import React from 'react';
import type {
  LiveClass,
  PlaybackSource,
  YouTubeLiveLifecycle,
  YouTubePlayerDiagnostic,
} from '../../types/lms';
import { resolvePlaybackSource } from '../../lib/videoProviders';
import { parseYouTubeUrl } from '../../lib/youtube';
import { WhiteLabelVideoPlayer } from './WhiteLabelVideoPlayer';
import { YouTubeEmbedPlayer } from './YouTubeEmbedPlayer';

interface ClassroomPlayerProps {
  liveClass?: LiveClass;
  source?: PlaybackSource;
  title: string;
  brandName?: string;
  liveLifecycle?: YouTubeLiveLifecycle;
  scheduledStartAt?: string;
  validateTrigger?: number;
  onDurationDetected?: (seconds: number) => void;
  onDiagnosticChange?: (diag: YouTubePlayerDiagnostic) => void;
}

/**
 * Strict source-type dispatcher for the coaching classroom.
 * - `youtube_embed`: renders the official YouTube IFrame Player API embed.
 * - `white_label_hls`: renders native HTML5 + hls.js player (NO iframe, NO YouTube UI).
 * - `white_label_mp4`: renders native HTML5 <video> player (NO iframe, NO YouTube UI).
 * - `provider_hosted`: renders documented white-label provider (Bunny / Cloudflare Stream).
 *
 * Never falls back silently from a white-label source to YouTube.
 */
export const ClassroomPlayer: React.FC<ClassroomPlayerProps> = ({
  liveClass,
  source: explicitSource,
  title,
  brandName,
  liveLifecycle,
  scheduledStartAt,
  validateTrigger,
  onDurationDetected,
  onDiagnosticChange,
}) => {
  const source = explicitSource ?? (liveClass ? resolvePlaybackSource(liveClass) : null);
  if (!source) return null;

  if (
    source.sourceType === 'white_label_hls' ||
    source.sourceType === 'white_label_mp4' ||
    source.sourceType === 'provider_hosted'
  ) {
    return (
      <WhiteLabelVideoPlayer
        source={source}
        title={title}
        brandName={brandName}
        onDurationDetected={onDurationDetected}
      />
    );
  }

  const parsedHint = liveClass
    ? parseYouTubeUrl(liveClass.originalYoutubeUrl ?? liveClass.youtubeUrl)
    : null;

  return (
    <YouTubeEmbedPlayer
      videoId={source.videoId ?? ''}
      title={title}
      isLive={source.classification === 'live'}
      liveLifecycle={liveLifecycle ?? liveClass?.liveStreamState ?? 'unknown'}
      scheduledStartAt={scheduledStartAt ?? liveClass?.scheduledStartAt}
      hasLivePathHint={Boolean(parsedHint?.hasLivePathHint)}
      startSeconds={parsedHint?.startSeconds}
      validateTrigger={validateTrigger}
      unavailable={!source.valid}
      onDurationDetected={onDurationDetected}
      onDiagnosticChange={onDiagnosticChange}
    />
  );
};
