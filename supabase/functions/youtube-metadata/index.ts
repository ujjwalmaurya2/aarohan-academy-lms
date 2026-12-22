// Supabase Edge Function: youtube-metadata
// Secure server-side proxy to official YouTube Data API v3.
// - Never exposes YOUTUBE_DATA_API_KEY to browser code.
// - Strictly validates videoId against /^[A-Za-z0-9_-]{11}$/ (NOT an open proxy).
// - Distinguishes missing API key (501), quota exceeded (429), deleted/private (404),
//   embedding disabled, and verified liveBroadcastContent lifecycle states.
//
// Deploy: supabase functions deploy youtube-metadata
// Secret: supabase secrets set YOUTUBE_DATA_API_KEY=your_server_api_key

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

function parseIsoDurationSeconds(iso?: string): number | undefined {
  if (!iso) return undefined;
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return undefined;
  const total = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return total > 0 ? total : undefined;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'GET') {
    return Response.json({ errorCode: 'malformed_url', message: 'Method not allowed.' }, { status: 405, headers: corsHeaders });
  }

  const url = new URL(req.url);
  const videoId = (url.searchParams.get('videoId') ?? '').trim();
  if (!VIDEO_ID_REGEX.test(videoId)) {
    return Response.json(
      { errorCode: 'missing_or_invalid_id', message: 'Provide a valid 11-character YouTube videoId.' },
      { status: 400, headers: corsHeaders }
    );
  }

  const apiKey = Deno.env.get('YOUTUBE_DATA_API_KEY');
  if (!apiKey) {
    return Response.json(
      {
        errorCode: 'api_key_missing',
        message: 'Server YOUTUBE_DATA_API_KEY is not configured. Configure the secret to enable verified live-stream checks.',
      },
      { status: 501, headers: corsHeaders }
    );
  }

  try {
    const ytUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    ytUrl.searchParams.set('part', 'snippet,contentDetails,status,liveStreamingDetails');
    ytUrl.searchParams.set('id', videoId);
    ytUrl.searchParams.set('key', apiKey);

    const ytRes = await fetch(ytUrl.toString());
    const ytJson = (await ytRes.json()) as {
      error?: { errors?: Array<{ reason?: string; message?: string }>; message?: string };
      items?: Array<{
        snippet?: {
          title?: string;
          channelTitle?: string;
          liveBroadcastContent?: 'live' | 'upcoming' | 'none';
          thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } };
        };
        contentDetails?: { duration?: string; regionRestriction?: { blocked?: string[]; allowed?: string[] } };
        status?: { privacyStatus?: 'public' | 'unlisted' | 'private'; embeddable?: boolean };
        liveStreamingDetails?: {
          actualStartTime?: string;
          actualEndTime?: string;
          scheduledStartTime?: string;
        };
      }>;
    };

    if (!ytRes.ok) {
      const reason = ytJson.error?.errors?.[0]?.reason;
      if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded' || ytRes.status === 429) {
        return Response.json(
          { errorCode: 'api_quota_exceeded', message: 'YouTube Data API quota exceeded.' },
          { status: 429, headers: corsHeaders }
        );
      }
      return Response.json(
        { errorCode: 'metadata_unavailable', message: 'YouTube Data API rejected the request.' },
        { status: ytRes.status, headers: corsHeaders }
      );
    }

    const item = ytJson.items?.[0];
    if (!item) {
      return Response.json(
        {
          errorCode: 'video_unavailable_or_deleted',
          liveLifecycle: 'unavailable',
          liveStatusVerified: true,
          message: 'Video not found in YouTube Data API (deleted, invalid ID, or set to Private).',
        },
        { status: 404, headers: corsHeaders }
      );
    }

    const liveBroadcast = item.snippet?.liveBroadcastContent ?? 'none';
    const liveDetails = item.liveStreamingDetails;
    let liveLifecycle: 'scheduled' | 'waiting' | 'live' | 'completed' | 'unknown' = 'unknown';

    if (liveBroadcast === 'live') {
      liveLifecycle = 'live';
    } else if (liveBroadcast === 'upcoming') {
      const schedMs = liveDetails?.scheduledStartTime ? new Date(liveDetails.scheduledStartTime).getTime() : NaN;
      liveLifecycle = Number.isFinite(schedMs) && schedMs <= Date.now() ? 'waiting' : 'scheduled';
    } else if (liveDetails?.actualEndTime) {
      liveLifecycle = 'completed';
    } else {
      liveLifecycle = 'completed';
    }

    const embeddable = item.status?.embeddable;
    const privacyStatus = item.status?.privacyStatus ?? 'unknown';

    return Response.json(
      {
        videoId,
        title: item.snippet?.title,
        channelName: item.snippet?.channelTitle,
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ??
          item.snippet?.thumbnails?.medium?.url ??
          item.snippet?.thumbnails?.default?.url,
        durationSeconds: parseIsoDurationSeconds(item.contentDetails?.duration),
        privacyStatus,
        embeddable,
        scheduledStartAt: liveDetails?.scheduledStartTime,
        liveLifecycle,
        liveStatusVerified: true,
        errorCode:
          privacyStatus === 'private'
            ? 'video_private'
            : embeddable === false
              ? 'embedding_disabled'
              : undefined,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch {
    return Response.json(
      { errorCode: 'network_error', message: 'Could not reach YouTube Data API.' },
      { status: 502, headers: corsHeaders }
    );
  }
});
