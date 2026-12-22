import type { LmsDatabaseState } from '../types/lms';
import { createSeedDatabase } from './seedData';
import { getPersistedSourceType } from '../lib/videoProviders';

export const STORAGE_KEY = 'aarohan_lms_demo_db_v4';
export const AUTH_STORAGE_KEY = 'aarohan_lms_demo_session_v1';

export function loadDemoDatabase(): LmsDatabaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedDatabase();
    const parsed = JSON.parse(raw) as LmsDatabaseState;
    if (!parsed || !Array.isArray(parsed.batches) || !Array.isArray(parsed.users)) {
      return createSeedDatabase();
    }
    // Non-destructively normalize legacy liveClass records to include explicit playbackSourceType,
    // preserve originalYoutubeUrl, and ensure liveStreamState exists without overwriting user data.
    if (Array.isArray(parsed.liveClasses)) {
      parsed.liveClasses = parsed.liveClasses.map((cls) => {
        const sourceType = getPersistedSourceType(cls);
        return {
          ...cls,
          playbackSourceType: sourceType,
          videoProvider: sourceType === 'youtube_embed' ? 'youtube' : 'white_label',
          originalYoutubeUrl:
            sourceType === 'youtube_embed' ? cls.originalYoutubeUrl ?? cls.youtubeUrl : cls.originalYoutubeUrl,
          liveStreamState: cls.liveStreamState ?? 'unknown',
        };
      });
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function saveDemoDatabase(state: LmsDatabaseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function resetDemoDatabase(): LmsDatabaseState {
  const seed = createSeedDatabase();
  saveDemoDatabase(seed);
  return seed;
}

export function loadSessionUserId(): string | null {
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, userId);
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
