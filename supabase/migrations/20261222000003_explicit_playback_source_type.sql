-- =============================================================================
-- Migration: Explicit Persisted Playback Source Type on live_classes
-- Supported values:
--   - youtube_embed   : Official YouTube iframe embed
--   - white_label_hls : Authorized HLS (.m3u8) played via hls.js / native HLS
--   - white_label_mp4 : Authorized MP4/WebM played via native HTML5 <video>
--   - provider_hosted : Bunny Stream / Cloudflare Stream documented integration
-- =============================================================================

do $$ begin
  create type playback_source_type as enum (
    'youtube_embed',
    'white_label_hls',
    'white_label_mp4',
    'provider_hosted'
  );
exception when duplicate_object then null; end $$;

alter table public.live_classes
  add column if not exists playback_source_type playback_source_type;

-- Backfill existing records deterministically without silently converting white-label to YouTube
update public.live_classes
set playback_source_type = case
  when video_provider = 'white_label' and wl_engine in ('bunny_stream', 'cloudflare_stream') then 'provider_hosted'::playback_source_type
  when video_provider = 'white_label' and wl_playback_url ~* '\.(mp4|webm|mov)(\?.*)?$' then 'white_label_mp4'::playback_source_type
  when video_provider = 'white_label' then 'white_label_hls'::playback_source_type
  else 'youtube_embed'::playback_source_type
end
where playback_source_type is null;

alter table public.live_classes
  alter column playback_source_type set not null,
  alter column playback_source_type set default 'youtube_embed';

alter table public.live_classes
  drop constraint if exists live_classes_provider_source_check;

alter table public.live_classes
  add constraint live_classes_explicit_source_check check (
    (playback_source_type = 'youtube_embed' and youtube_video_id ~ '^[A-Za-z0-9_-]{11}$')
    or (playback_source_type = 'white_label_hls' and wl_playback_url ~* '^https?://.*\.m3u8(\?.*)?$')
    or (playback_source_type = 'white_label_mp4' and wl_playback_url ~* '^https?://.*\.(mp4|webm|mov)(\?.*)?$')
    or (
      playback_source_type = 'provider_hosted'
      and wl_engine in ('bunny_stream', 'cloudflare_stream')
      and (wl_playback_url is not null or wl_video_id is not null)
    )
  );
