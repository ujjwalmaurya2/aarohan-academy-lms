import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';
import {
  buildYouTubeEmbedUrl,
  fetchYouTubeMetadata,
  formatCountdown,
  mapYouTubePlayerError,
  parseYouTubeUrl,
} from '../lib/youtube';
import {
  getPersistedSourceType,
  resolvePlaybackSource,
  validateSourceByType,
  validateWhiteLabelConfig,
  validateWhiteLabelInput,
} from '../lib/videoProviders';
import { ClassroomPlayer } from '../components/classroom/ClassroomPlayer';
import { YouTubeDiagnosticsPanel } from '../components/classroom/YouTubeDiagnosticsPanel';
import { evaluatePracticeAttempt } from '../lib/scoring';
import { createSeedDatabase } from '../data/seedData';
import { parseCsvText } from '../lib/utils';

describe('YouTube URL parser & validator', () => {
  it('extracts video ID from standard watch URL', () => {
    const res = parseYouTubeUrl('https://www.youtube.com/watch?v=M7lc1UVf-VE');
    expect(res.valid).toBe(true);
    expect(res.videoId).toBe('M7lc1UVf-VE');
    expect(res.sourceFormat).toBe('watch');
  });

  it('extracts video ID from youtu.be short URL', () => {
    const res = parseYouTubeUrl('https://youtu.be/aqz-KE-bpKQ');
    expect(res.valid).toBe(true);
    expect(res.videoId).toBe('aqz-KE-bpKQ');
    expect(res.sourceFormat).toBe('short');
  });

  it('extracts video ID from /live/ URL', () => {
    const res = parseYouTubeUrl('https://www.youtube.com/live/YE7VzlLtp-4?feature=share');
    expect(res.valid).toBe(true);
    expect(res.videoId).toBe('YE7VzlLtp-4');
    expect(res.sourceFormat).toBe('live');
  });

  it('extracts video ID from /embed/ and /shorts/ URLs', () => {
    const res = parseYouTubeUrl('https://www.youtube.com/embed/M7lc1UVf-VE');
    expect(res.valid).toBe(true);
    expect(res.videoId).toBe('M7lc1UVf-VE');
    expect(res.sourceFormat).toBe('embed');

    const shorts = parseYouTubeUrl('https://www.youtube.com/shorts/aqz-KE-bpKQ');
    expect(shorts.valid).toBe(true);
    expect(shorts.videoId).toBe('aqz-KE-bpKQ');
    expect(shorts.sourceFormat).toBe('shorts');
  });

  it('rejects non-YouTube domains and invalid IDs', () => {
    expect(parseYouTubeUrl('https://vimeo.com/123456789').valid).toBe(false);
    expect(parseYouTubeUrl('https://youtube.com/watch?v=short').valid).toBe(false);
    expect(parseYouTubeUrl('not a url').valid).toBe(false);
    expect(parseYouTubeUrl('').valid).toBe(false);
  });

  it('builds a policy-compliant YouTube embed URL', () => {
    const url = buildYouTubeEmbedUrl('M7lc1UVf-VE');
    expect(url).toContain('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?');
    expect(url).toContain('enablejsapi=1');
    expect(url).toContain('playsinline=1');
    expect(url).toContain('controls=1');

    const alt = buildYouTubeEmbedUrl('M7lc1UVf-VE', { host: 'youtube.com', startSeconds: 95 });
    expect(alt).toContain('https://www.youtube.com/embed/M7lc1UVf-VE?');
    expect(alt).toContain('start=95');
  });

  it('preserves originalUrl, handles reordered query params, tracking params, and /live/ hint', () => {
    const reordered = parseYouTubeUrl('https://www.youtube.com/watch?feature=share&si=abc123&v=M7lc1UVf-VE&t=1m30s');
    expect(reordered.valid).toBe(true);
    expect(reordered.videoId).toBe('M7lc1UVf-VE');
    expect(reordered.originalUrl).toContain('feature=share');
    expect(reordered.canonicalUrl).toBe('https://www.youtube.com/watch?v=M7lc1UVf-VE');
    expect(reordered.startSeconds).toBe(90);
    expect(reordered.hasLivePathHint).toBe(false);

    const live = parseYouTubeUrl('https://www.youtube.com/live/YE7VzlLtp-4/?si=track');
    expect(live.valid).toBe(true);
    expect(live.videoId).toBe('YE7VzlLtp-4');
    expect(live.hasLivePathHint).toBe(true);
    expect(live.originalUrl).toBe('https://www.youtube.com/live/YE7VzlLtp-4/?si=track');
  });

  it('rejects spoofing domains containing youtube.com in path/query and dangerous schemes', () => {
    const spoof1 = parseYouTubeUrl('https://evil.example/?next=https://youtube.com/watch?v=M7lc1UVf-VE');
    expect(spoof1.valid).toBe(false);
    expect(spoof1.errorCode).toBe('unsupported_host');

    const spoof2 = parseYouTubeUrl('https://notyoutube.com/watch?v=M7lc1UVf-VE');
    expect(spoof2.valid).toBe(false);
    expect(spoof2.errorCode).toBe('unsupported_host');

    const jsScheme = parseYouTubeUrl('javascript:alert(1)');
    expect(jsScheme.valid).toBe(false);
    expect(jsScheme.errorCode).toBe('malformed_url');

    const missingId = parseYouTubeUrl('https://www.youtube.com/watch?list=PL123');
    expect(missingId.valid).toBe(false);
    expect(missingId.errorCode).toBe('missing_or_invalid_id');
  });
});

describe('YouTube metadata fetching & error diagnostics', () => {
  it('returns structured metadata via official oEmbed when no API proxy is configured', async () => {
    const parsed = parseYouTubeUrl('https://youtu.be/M7lc1UVf-VE?si=unlisted');
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          title: 'Unlisted Demo Lecture',
          author_name: 'Aarohan Faculty',
          thumbnail_url: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const meta = await fetchYouTubeMetadata(parsed, { proxyUrl: '', fetchImpl: mockFetch as typeof fetch });
    expect(meta.metadataStatus).toBe('loaded');
    expect(meta.metadataSource).toBe('oembed');
    expect(meta.title).toBe('Unlisted Demo Lecture');
    expect(meta.channelName).toBe('Aarohan Faculty');
    expect(meta.liveLifecycle).toBe('unknown');
    expect(meta.liveStatusVerified).toBe(false);
    expect(meta.originalUrl).toBe('https://youtu.be/M7lc1UVf-VE?si=unlisted');
  });

  it('handles oEmbed 404/network failure without falsely marking video deleted', async () => {
    const parsed = parseYouTubeUrl('https://www.youtube.com/watch?v=M7lc1UVf-VE');
    const notFound = await fetchYouTubeMetadata(parsed, {
      proxyUrl: '',
      fetchImpl: (async () => new Response('Not found', { status: 404 })) as typeof fetch,
    });
    expect(notFound.metadataStatus).toBe('unavailable');
    expect(notFound.liveStatusVerified).toBe(false);
    expect(notFound.liveLifecycle).toBe('unknown');

    const netErr = await fetchYouTubeMetadata(parsed, {
      proxyUrl: '',
      fetchImpl: (async () => {
        throw new Error('Offline');
      }) as typeof fetch,
    });
    expect(netErr.errorCode).toBe('api_key_missing');
    expect(netErr.liveLifecycle).toBe('unknown');
    expect(netErr.errorMessage).toContain('does NOT mean the video is deleted');
  });

  it('handles server proxy API key missing (501), quota exceeded (429), and verified live/scheduled/completed states', async () => {
    const parsed = parseYouTubeUrl('https://www.youtube.com/live/YE7VzlLtp-4');

    const quota = await fetchYouTubeMetadata(parsed, {
      proxyUrl: 'https://proxy.example/yt',
      fetchImpl: (async () =>
        new Response(JSON.stringify({ errorCode: 'api_quota_exceeded', message: 'Quota hit' }), {
          status: 429,
        })) as typeof fetch,
    });
    expect(quota.metadataStatus).toBe('quota_exceeded');
    expect(quota.errorCode).toBe('api_quota_exceeded');

    const verifiedLive = await fetchYouTubeMetadata(parsed, {
      proxyUrl: 'https://proxy.example/yt',
      fetchImpl: (async () =>
        new Response(
          JSON.stringify({
            title: 'Live History Class',
            channelName: 'Aarohan',
            durationSeconds: 0,
            embeddable: true,
            privacyStatus: 'unlisted',
            liveLifecycle: 'live',
            liveStatusVerified: true,
          }),
          { status: 200 }
        )) as typeof fetch,
    });
    expect(verifiedLive.liveStatusVerified).toBe(true);
    expect(verifiedLive.liveLifecycle).toBe('live');
    expect(verifiedLive.privacyStatus).toBe('unlisted');

    const fallbackFrom501 = await fetchYouTubeMetadata(parsed, {
      proxyUrl: 'https://proxy.example/yt',
      fetchImpl: (async (url: string) => {
        if (url.startsWith('https://proxy.example')) {
          return new Response(JSON.stringify({ errorCode: 'api_key_missing' }), { status: 501 });
        }
        return new Response(JSON.stringify({ title: 'Fallback oEmbed Title', author_name: 'Channel' }), {
          status: 200,
        });
      }) as typeof fetch,
    });
    expect(fallbackFrom501.metadataSource).toBe('oembed');
    expect(fallbackFrom501.title).toBe('Fallback oEmbed Title');
    expect(fallbackFrom501.liveStatusVerified).toBe(false);
  });

  it('maps YouTube IFrame Player API error codes accurately and handles scheduled streams', () => {
    expect(mapYouTubePlayerError(2).diagnosticCode).toBe('missing_or_invalid_id');
    expect(mapYouTubePlayerError(5).diagnosticCode).toBe('player_error');
    expect(mapYouTubePlayerError(100).diagnosticCode).toBe('video_unavailable_or_deleted');
    expect(mapYouTubePlayerError(101).diagnosticCode).toBe('embedding_disabled');
    expect(mapYouTubePlayerError(150).diagnosticCode).toBe('embedding_disabled');
    expect(mapYouTubePlayerError(153).diagnosticCode).toBe('configuration_error');

    const futureIso = new Date(Date.now() + 3600_000).toISOString();
    expect(mapYouTubePlayerError(100, { scheduledStartAt: futureIso }).diagnosticCode).toBe('scheduled_not_started');
    expect(formatCountdown(futureIso)).toBeTruthy();
  });

  it('renders YouTubeDiagnosticsPanel with parsed ID, source type, and no secrets', () => {
    render(
      <YouTubeDiagnosticsPanel
        videoId="M7lc1UVf-VE"
        originalUrl="https://youtu.be/M7lc1UVf-VE?si=demo"
        liveLifecycle="unknown"
        metadata={{
          originalUrl: 'https://youtu.be/M7lc1UVf-VE?si=demo',
          videoId: 'M7lc1UVf-VE',
          sourceProvider: 'youtube',
          sourceType: 'youtube_embed',
          title: 'IFrame Player Demo',
          channelName: 'Google Developers',
          liveLifecycle: 'unknown',
          liveStatusVerified: false,
          metadataSource: 'oembed',
          metadataStatus: 'loaded',
          lastValidatedAt: new Date().toISOString(),
        }}
        playerDiagnostic={{
          status: 'error',
          errorCode: 150,
          diagnosticCode: 'embedding_disabled',
          message: 'Embedding is disabled by the owner.',
          suggestedAction: 'Enable Allow embedding in YouTube Studio.',
        }}
      />
    );
    expect(screen.getByText('M7lc1UVf-VE')).toBeInTheDocument();
    expect(screen.getByText('youtube_embed')).toBeInTheDocument();
    expect(screen.getByText(/YT Error 150/i)).toBeInTheDocument();
    expect(screen.getByText(/Enable Allow embedding/i)).toBeInTheDocument();
  });
});

describe('Authoritative scoring engine', () => {
  it('calculates positive, negative, unanswered, and multi-select scores accurately', () => {
    const seed = createSeedDatabase();
    const dpp = seed.practiceSets.find((s) => s.id === 'set-a-dpp-1')!;
    const attempt = evaluatePracticeAttempt({
      practiceSet: dpp,
      questions: seed.questions,
      studentId: 'user-stu-a',
      startedAt: new Date().toISOString(),
      durationSeconds: 180,
      responses: {
        'q-1': { selectedOptionIds: ['b'], markedForReview: false }, // correct (+2)
        'q-2': { selectedOptionIds: ['a'], markedForReview: false }, // wrong (-0.66)
        'q-3': { selectedOptionIds: [], markedForReview: false }, // unanswered (0)
        'q-4': { selectedOptionIds: ['a', 'b'], markedForReview: true }, // multi-select correct (+4)
      },
    });

    expect(attempt.correctCount).toBe(2);
    expect(attempt.incorrectCount).toBe(1);
    expect(attempt.unansweredCount).toBe(1);
    expect(attempt.maxScore).toBe(10);
    expect(attempt.score).toBeCloseTo(5.34, 2);
    expect(attempt.accuracyPercent).toBe(67);
    expect(attempt.scoringSource).toBe('server_authoritative_demo_adapter');
  });
});

describe('Batch isolation seed integrity', () => {
  it('keeps Batch A live classes and materials strictly separate from Batch B and C', () => {
    const seed = createSeedDatabase();
    const batchAClassIds = seed.liveClasses.filter((c) => c.batchId === 'batch-a').map((c) => c.id);
    const batchBClassIds = seed.liveClasses.filter((c) => c.batchId === 'batch-b').map((c) => c.id);
    expect(batchAClassIds.length).toBeGreaterThan(0);
    expect(batchBClassIds.length).toBeGreaterThan(0);
    expect(batchAClassIds.some((id) => batchBClassIds.includes(id))).toBe(false);
    expect(seed.liveClasses.some((c) => !c.isPublished && c.adminStatus === 'draft')).toBe(true);
  });

  it('parses quoted CSV question rows cleanly', () => {
    const csv = `prompt,option_a,option_b,correct\n"What is, historically, Indus?",River,Mountain,a`;
    const parsed = parseCsvText(csv);
    expect(parsed.headers).toEqual(['prompt', 'option_a', 'option_b', 'correct']);
    expect(parsed.rows[0][0]).toBe('What is, historically, Indus?');
    expect(parsed.rows[0][3]).toBe('a');
  });
});

describe('White-label video provider adapter', () => {
  it('validates Bunny Stream Library ID + GUID and rejects YouTube URLs', () => {
    const ok = validateWhiteLabelConfig({
      engine: 'bunny_stream',
      libraryId: '123456',
      videoId: '123e4567-e89b-12d3-a456-426614174000',
    });
    expect(ok.valid).toBe(true);
    expect(ok.embedUrl).toContain('iframe.mediadelivery.net/embed/123456/');

    const rejectedYt = validateWhiteLabelConfig({
      engine: 'bunny_stream',
      playbackUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    });
    expect(rejectedYt.valid).toBe(false);
  });

  it('validates Cloudflare Stream subdomain + 32-char UID', () => {
    const ok = validateWhiteLabelConfig({
      engine: 'cloudflare_stream',
      customerCode: 'customer-abc123.cloudflarestream.com',
      videoId: '0123456789abcdef0123456789abcdef',
    });
    expect(ok.valid).toBe(true);
    expect(ok.playbackUrl).toContain('/manifest/video.m3u8');

    const bad = validateWhiteLabelConfig({
      engine: 'cloudflare_stream',
      customerCode: 'invalid.example.com',
      videoId: 'short',
    });
    expect(bad.valid).toBe(false);
  });

  it('validates direct HLS/MP4 URL and blocks ordinary YouTube URLs', () => {
    const ok = validateWhiteLabelConfig({
      engine: 'direct_hls',
      playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    });
    expect(ok.valid).toBe(true);

    const badYt = validateWhiteLabelConfig({
      engine: 'direct_hls',
      playbackUrl: 'https://youtu.be/aqz-KE-bpKQ',
    });
    expect(badYt.valid).toBe(false);
  });

  it('resolves cls-a-2 as white_label_hls custom player and cls-a-1 as youtube_embed', () => {
    const seed = createSeedDatabase();
    const wl = resolvePlaybackSource(seed.liveClasses.find((c) => c.id === 'cls-a-2')!);
    expect(wl.sourceType).toBe('white_label_hls');
    expect(wl.provider).toBe('white_label');
    expect(wl.valid).toBe(true);
    expect(wl.capabilities.customControls).toBe(true);
    expect(wl.capabilities.nativeBrandingRemoved).toBe(true);
    expect(wl.youtubeDisclaimer).toBeUndefined();

    const yt = resolvePlaybackSource(seed.liveClasses.find((c) => c.id === 'cls-a-1')!);
    expect(yt.sourceType).toBe('youtube_embed');
    expect(yt.provider).toBe('youtube');
    expect(yt.valid).toBe(true);
    expect(yt.capabilities.nativeBrandingRemoved).toBe(false);
    expect(yt.youtubeDisclaimer).toBeTruthy();
  });

  it('NEVER silently falls back from a white-label source to YouTube when config is missing', () => {
    const seed = createSeedDatabase();
    const brokenWl = {
      ...seed.liveClasses[0],
      playbackSourceType: 'white_label_hls' as const,
      videoProvider: 'white_label' as const,
      whiteLabelConfig: undefined,
      youtubeUrl: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      youtubeVideoId: 'M7lc1UVf-VE',
    };
    const resolved = resolvePlaybackSource(brokenWl);
    expect(resolved.sourceType).toBe('white_label_hls');
    expect(resolved.provider).toBe('white_label');
    expect(resolved.valid).toBe(false);
    expect(resolved.embedUrl).toBeUndefined();
    expect(resolved.youtubeDisclaimer).toBeUndefined();
  });

  it('rejects YouTube URLs across white_label_hls, white_label_mp4, and provider_hosted', () => {
    const ytUrl = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
    expect(validateSourceByType('white_label_hls', { config: { playbackUrl: ytUrl } }).valid).toBe(false);
    expect(validateSourceByType('white_label_mp4', { config: { playbackUrl: ytUrl } }).valid).toBe(false);
    expect(validateSourceByType('provider_hosted', { config: { engine: 'bunny_stream', playbackUrl: ytUrl } }).valid).toBe(false);
  });

  it('accepts valid direct MP4 URLs under white_label_mp4 and rejects .m3u8 under white_label_mp4', () => {
    expect(
      validateSourceByType('white_label_mp4', {
        config: { playbackUrl: 'https://cdn.example.com/lecture-1.mp4' },
      }).valid
    ).toBe(true);
    expect(
      validateSourceByType('white_label_mp4', {
        config: { playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' },
      }).valid
    ).toBe(false);
  });

  it('infers legacy persisted source types accurately without turning white-label into YouTube', () => {
    const seed = createSeedDatabase();
    expect(
      getPersistedSourceType({
        ...seed.liveClasses[0],
        playbackSourceType: undefined,
        videoProvider: 'white_label',
        whiteLabelConfig: { engine: 'direct_mp4', playbackUrl: 'https://cdn.example.com/a.mp4' },
      })
    ).toBe('white_label_mp4');
    expect(
      getPersistedSourceType({
        ...seed.liveClasses[0],
        playbackSourceType: undefined,
        videoProvider: 'white_label',
        whiteLabelConfig: { engine: 'bunny_stream', libraryId: '123456', videoId: '123e4567-e89b-12d3-a456-426614174000' },
      })
    ).toBe('provider_hosted');
  });

  it('mounts zero YouTube iframes for white_label_hls and white_label_mp4 ClassroomPlayer renders', () => {
    const seed = createSeedDatabase();
    const hlsClass = seed.liveClasses.find((c) => c.id === 'cls-a-2')!;
    const { container, unmount } = render(<ClassroomPlayer liveClass={hlsClass} title={hlsClass.title} />);
    expect(container.querySelectorAll('iframe').length).toBe(0);
    expect(container.querySelectorAll('video').length).toBe(1);
    unmount();

    const mp4Class = {
      ...hlsClass,
      id: 'cls-mp4-test',
      playbackSourceType: 'white_label_mp4' as const,
      whiteLabelConfig: {
        engine: 'direct_mp4' as const,
        playbackUrl: 'https://cdn.example.com/lecture.mp4?token=signed123',
      },
    };
    const mp4Render = render(<ClassroomPlayer liveClass={mp4Class} title="MP4 Lecture" />);
    expect(mp4Render.container.querySelectorAll('iframe').length).toBe(0);
    expect(mp4Render.container.querySelectorAll('video').length).toBe(1);
    mp4Render.unmount();

    const ytClass = seed.liveClasses.find((c) => c.id === 'cls-a-1')!;
    const ytRender = render(<ClassroomPlayer liveClass={ytClass} title={ytClass.title} />);
    expect(ytRender.container.querySelectorAll('iframe').length).toBe(1);
    expect(ytRender.container.querySelectorAll('video').length).toBe(0);
    ytRender.unmount();
  });

  it('auto-detects plain & signed HLS and MP4 URLs in validateWhiteLabelInput', () => {
    const plainHls = validateWhiteLabelInput({
      engine: 'auto',
      playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    });
    expect(plainHls.valid).toBe(true);
    expect(plainHls.detectedSourceType).toBe('white_label_hls');
    expect(plainHls.detectedEngine).toBe('direct_hls');

    const signedHls = validateWhiteLabelInput({
      engine: 'auto',
      playbackUrl: 'https://cdn.aarohan.example/live/master.m3u8?token=abc&expires=1799999999',
    });
    expect(signedHls.valid).toBe(true);
    expect(signedHls.detectedSourceType).toBe('white_label_hls');
    expect(signedHls.playbackUrl).toContain('token=abc');

    const plainMp4 = validateWhiteLabelInput({
      engine: 'auto',
      playbackUrl: 'https://cdn.aarohan.example/vod/ch1.mp4',
    });
    expect(plainMp4.valid).toBe(true);
    expect(plainMp4.detectedSourceType).toBe('white_label_mp4');
    expect(plainMp4.detectedEngine).toBe('direct_mp4');

    const signedMp4 = validateWhiteLabelInput({
      engine: 'auto',
      playbackUrl: 'https://cdn.aarohan.example/vod/ch1.mp4?Signature=xyz&Policy=123',
    });
    expect(signedMp4.valid).toBe(true);
    expect(signedMp4.detectedSourceType).toBe('white_label_mp4');
    expect(signedMp4.playbackUrl).toContain('Signature=xyz');
  });

  it('flags YouTube URLs inside White-Label Video explicitly without silently switching', () => {
    const ytUrl = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
    const res = validateWhiteLabelInput({ engine: 'auto', playbackUrl: ytUrl });
    expect(res.valid).toBe(false);
    expect(res.isYouTubeUrl).toBe(true);
    expect(res.youtubeUrl).toBe(ytUrl);
    expect(res.detectedSourceType).toBeUndefined();
    expect(res.error).toContain('Switch to YouTube Link');

    const bunnyYt = validateWhiteLabelInput({ engine: 'bunny_stream', playbackUrl: 'https://youtu.be/aqz-KE-bpKQ' });
    expect(bunnyYt.valid).toBe(false);
    expect(bunnyYt.isYouTubeUrl).toBe(true);
  });

  it('rejects missing provider credentials and unsupported URL extensions cleanly', () => {
    const missingBunny = validateWhiteLabelInput({ engine: 'bunny_stream', libraryId: '', videoId: '' });
    expect(missingBunny.valid).toBe(false);

    const missingCf = validateWhiteLabelInput({ engine: 'cloudflare_stream', customerCode: '', videoId: '' });
    expect(missingCf.valid).toBe(false);

    const badExt = validateWhiteLabelInput({ engine: 'auto', playbackUrl: 'https://cdn.example.com/file.txt' });
    expect(badExt.valid).toBe(false);
  });

  it('validates Bunny Stream and Cloudflare Stream identifiers via validateWhiteLabelInput', () => {
    const bunny = validateWhiteLabelInput({
      engine: 'bunny_stream',
      libraryId: '123456',
      videoId: '123e4567-e89b-12d3-a456-426614174000',
    });
    expect(bunny.valid).toBe(true);
    expect(bunny.detectedSourceType).toBe('provider_hosted');
    expect(bunny.detectedEngine).toBe('bunny_stream');

    const cf = validateWhiteLabelInput({
      engine: 'cloudflare_stream',
      customerCode: 'customer-abc123.cloudflarestream.com',
      videoId: '0123456789abcdef0123456789abcdef',
    });
    expect(cf.valid).toBe(true);
    expect(cf.detectedSourceType).toBe('provider_hosted');
    expect(cf.detectedEngine).toBe('cloudflare_stream');
  });

  it('renders clear error state and zero YouTube iframes for unavailable white-label classes', () => {
    const seed = createSeedDatabase();
    const unavailableWl = {
      ...seed.liveClasses.find((c) => c.id === 'cls-a-2')!,
      adminStatus: 'unavailable' as const,
      simulateUnavailable: true,
    };
    const { container, unmount } = render(<ClassroomPlayer liveClass={unavailableWl} title="Unavailable stream" />);
    expect(container.querySelectorAll('iframe').length).toBe(0);
    expect(screen.getByText(/White-label stream not configured or unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/marked unavailable by the institute/i)).toBeInTheDocument();
    unmount();
  });
});

describe('Public site rendering', () => {
  it('renders Aarohan Academy homepage with demo notice and batch explorer', () => {
    render(<App />);
    expect(screen.getAllByText(/Aarohan Academy/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/DEMO MODE/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Live Batch Isolation Explorer/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Try Student Portal/i })).toBeInTheDocument();
  });
});
