import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock, HelpCircle, Info } from 'lucide-react';
import type {
  YouTubeLiveLifecycle,
  YouTubePlayerDiagnostic,
  YouTubeVideoMetadata,
} from '../../types/lms';
import { getLiveLifecycleLabel } from '../../lib/youtube';
import { Badge } from '../ui';

interface YouTubeDiagnosticsPanelProps {
  videoId?: string;
  originalUrl?: string;
  metadata?: YouTubeVideoMetadata | null;
  playerDiagnostic?: YouTubePlayerDiagnostic | null;
  liveLifecycle?: YouTubeLiveLifecycle;
}

function formatTs(iso?: string): string {
  if (!iso) return 'Not validated yet';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }) + ' IST';
  } catch {
    return iso;
  }
}

function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return 'Auto (from player)';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

/**
 * Structured Admin Diagnostics Panel for YouTube URLs.
 * Never exposes API secrets, cookies, authorization headers, or private tokens.
 */
export const YouTubeDiagnosticsPanel: React.FC<YouTubeDiagnosticsPanelProps> = ({
  videoId,
  originalUrl,
  metadata,
  playerDiagnostic,
  liveLifecycle,
}) => {
  const effectiveLifecycle: YouTubeLiveLifecycle = liveLifecycle ?? metadata?.liveLifecycle ?? 'unknown';

  const metaTone =
    metadata?.metadataStatus === 'loaded'
      ? 'green'
      : metadata?.metadataStatus === 'unavailable' || metadata?.metadataStatus === 'error'
        ? 'amber'
        : metadata?.metadataStatus === 'quota_exceeded' || metadata?.metadataStatus === 'missing_api_key'
          ? 'amber'
          : 'neutral';

  const playerTone =
    playerDiagnostic?.status === 'ready' ||
    playerDiagnostic?.status === 'playing' ||
    playerDiagnostic?.status === 'ended'
      ? 'green'
      : playerDiagnostic?.status === 'error'
        ? 'red'
        : playerDiagnostic?.status === 'initializing' || playerDiagnostic?.status === 'buffering'
          ? 'blue'
          : 'neutral';

  const lifecycleTone =
    effectiveLifecycle === 'live'
      ? 'red'
      : effectiveLifecycle === 'scheduled' || effectiveLifecycle === 'waiting'
        ? 'amber'
        : effectiveLifecycle === 'completed'
          ? 'green'
          : effectiveLifecycle === 'unavailable'
            ? 'red'
            : 'neutral';

  const suggestedAction =
    playerDiagnostic?.suggestedAction ??
    (metadata?.metadataStatus === 'missing_api_key'
      ? 'Click "Validate playback" to verify the official embed initializes. Configure YOUTUBE_DATA_API_KEY in the server Edge Function for verified live-stream checks.'
      : metadata?.metadataStatus === 'quota_exceeded'
        ? 'Retry metadata fetch later or proceed using the validated video ID and playback check.'
        : metadata?.metadataStatus === 'unavailable'
          ? 'Check visibility in YouTube Studio (ensure Unlisted or Public, not Private) and allow embedding.'
          : 'Confirm playback inside the preview player before publishing to students.');

  return (
    <div className="space-y-3 rounded-xl border border-[#CBD5E1] bg-white p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#172554]">
          <Activity className="h-4 w-4 text-[#3156D9]" />
          YouTube Diagnostics
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral">youtube_embed</Badge>
          <Badge tone={lifecycleTone}>
            {getLiveLifecycleLabel(effectiveLifecycle)}
            {metadata?.liveStatusVerified ? '' : ' (unverified)'}
          </Badge>
        </div>
      </div>

      {/* Key Diagnostics Grid */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">Parsed Video ID</p>
          <p className="mt-0.5 font-mono font-bold text-[#172554]">{videoId || '—'}</p>
          {originalUrl && (
            <p className="mt-0.5 truncate text-[10px] text-[#64748B]" title={originalUrl}>
              Original: {originalUrl}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">Metadata Fetch</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone={metaTone}>
              {metadata?.metadataStatus ? metadata.metadataStatus.replace(/_/g, ' ') : 'pending'}
            </Badge>
            <span className="text-[10px] text-[#64748B]">
              Source: {metadata?.metadataSource ?? 'none'}
            </span>
          </div>
          {metadata?.errorCode && (
            <p className="mt-1 text-[10px] font-semibold text-[#92400E]">Code: {metadata.errorCode}</p>
          )}
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">Player Initialization</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone={playerTone}>{playerDiagnostic?.status ?? 'idle'}</Badge>
            {playerDiagnostic?.errorCode !== undefined && (
              <span className="text-[10px] font-bold text-[#DC2626]">
                YT Error {playerDiagnostic.errorCode}
              </span>
            )}
          </div>
          {playerDiagnostic?.embedHost && (
            <p className="mt-0.5 text-[10px] text-[#64748B]">Host: {playerDiagnostic.embedHost}</p>
          )}
        </div>
      </div>

      {/* Metadata Snapshot (when retrieved) */}
      {metadata && (metadata.title || metadata.thumbnailUrl || metadata.channelName) && (
        <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:flex-row sm:items-center">
          {metadata.thumbnailUrl && (
            <img
              src={metadata.thumbnailUrl}
              alt={metadata.title ?? 'YouTube thumbnail'}
              className="h-16 w-28 shrink-0 rounded-md border border-[#E2E8F0] object-cover"
            />
          )}
          <div className="min-w-0 flex-1 space-y-0.5">
            {metadata.title && (
              <p className="truncate font-bold text-[#172554]" title={metadata.title}>
                {metadata.title}
              </p>
            )}
            <p className="text-[11px] text-[#475569]">
              Channel: <strong>{metadata.channelName ?? 'Unavailable'}</strong> · Duration:{' '}
              <strong>{formatDuration(metadata.durationSeconds)}</strong>
              {metadata.privacyStatus && metadata.privacyStatus !== 'unknown' && (
                <> · Privacy: <strong className="capitalize">{metadata.privacyStatus}</strong></>
              )}
            </p>
            <p className="text-[10px] text-[#64748B]">
              Note: Metadata lookup does not guarantee embedding or playback in every browser.
            </p>
          </div>
        </div>
      )}

      {/* Status / Error Message */}
      {(playerDiagnostic?.message || metadata?.errorMessage) && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
            playerDiagnostic?.status === 'error'
              ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
              : metadata?.metadataStatus === 'loaded' && !metadata.errorCode
                ? 'border-[#DCFCE7] bg-[#F0FDF4] text-[#166534]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
          }`}
        >
          {playerDiagnostic?.status === 'error' ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : metadata?.metadataStatus === 'loaded' && !metadata.errorCode ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : metadata?.metadataStatus === 'missing_api_key' ? (
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{playerDiagnostic?.status === 'error' ? playerDiagnostic.message : metadata?.errorMessage ?? playerDiagnostic?.message}</span>
        </div>
      )}

      {/* Timestamp + Suggested Action */}
      <div className="flex flex-col justify-between gap-1.5 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#475569] sm:flex-row sm:items-center">
        <span className="inline-flex items-center gap-1 text-[#64748B]">
          <Clock className="h-3.5 w-3.5" />
          Last checked: {formatTs(playerDiagnostic?.checkedAt ?? metadata?.lastValidatedAt)}
        </span>
        <span className="text-right font-medium text-[#172554]">Next: {suggestedAction}</span>
      </div>
    </div>
  );
};
