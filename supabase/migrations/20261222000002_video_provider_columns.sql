-- =============================================================================
-- Migration: Add Multi-Provider Playback Columns (YouTube + White-Label Video)
-- Supports Bunny Stream, Cloudflare Stream, and signed HLS/MP4 manifests.
-- Never store provider API secrets or token-signing keys in this table.
-- =============================================================================

do $$ begin
  create type video_provider_type as enum ('youtube', 'white_label');
exception when duplicate_object then null; end $$;

do $$ begin
  create type white_label_engine_type as enum ('bunny_stream', 'cloudflare_stream', 'direct_hls');
exception when duplicate_object then null; end $$;

alter table public.live_classes
  add column if not exists video_provider video_provider_type not null default 'youtube',
  add column if not exists wl_engine white_label_engine_type,
  add column if not exists wl_library_id text,
  add column if not exists wl_video_id text,
  add column if not exists wl_customer_code text,
  add column if not exists wl_playback_url text,
  add column if not exists wl_is_live_stream boolean not null default false,
  add column if not exists wl_requires_signed_token boolean not null default false;

-- Allow nullable YouTube fields when a class uses a white-label video provider
alter table public.live_classes
  alter column youtube_video_id drop not null,
  alter column youtube_url drop not null;

alter table public.live_classes
  drop constraint if exists live_classes_youtube_video_id_check;

alter table public.live_classes
  add constraint live_classes_provider_source_check check (
    (video_provider = 'youtube' and youtube_video_id ~ '^[A-Za-z0-9_-]{11}$')
    or (
      video_provider = 'white_label'
      and wl_engine is not null
      and (wl_playback_url is not null or wl_video_id is not null)
    )
  );
