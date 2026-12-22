-- =============================================================================
-- Migration: YouTube Diagnostics Metadata & Explicit Live-Stream Lifecycle State
-- Additive & non-destructive: preserves all existing live_classes records.
-- =============================================================================

alter table public.live_classes
  add column if not exists original_youtube_url text,
  add column if not exists youtube_metadata jsonb,
  add column if not exists live_stream_state text default 'unknown';

-- Backfill original_youtube_url for existing YouTube classes without overwriting
update public.live_classes
set original_youtube_url = youtube_url
where playback_source_type = 'youtube_embed'
  and (original_youtube_url is null or original_youtube_url = '')
  and youtube_url is not null
  and youtube_url <> '';

-- Normalize null live_stream_state safely
update public.live_classes
set live_stream_state = 'unknown'
where live_stream_state is null;

alter table public.live_classes
  drop constraint if exists live_classes_live_stream_state_check;

alter table public.live_classes
  add constraint live_classes_live_stream_state_check check (
    live_stream_state in ('scheduled', 'waiting', 'live', 'completed', 'unavailable', 'unknown')
  );
