import type { Movie, MovieDetail, ModelSearchResult, SystemHealth } from '../types';

/**
 * Resolves the backend API base URL:
 * - In Production (e.g. Vercel): Reads `import.meta.env.VITE_API_BASE_URL`.
 * - In Local Development: Falls back to `/api` (proxied by Vite to http://localhost:8000).
 * Handles trailing slashes and ensures no duplicate `/api/api` paths.
 */
export const getApiBase = (): string => {
  const rawBase = import.meta.env.VITE_API_BASE_URL;
  if (!rawBase || typeof rawBase !== 'string') {
    return '/api';
  }
  const trimmed = rawBase.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '/api';
  }
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const API_BASE = getApiBase();

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes client cache
const MAX_CACHE_ENTRIES = 160;

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

let cacheEpoch = 0;
const responseCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

function getCached<T>(key: string): T | undefined {
  const entry = responseCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return undefined;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

export function clearApiCache(): void {
  cacheEpoch += 1;
  responseCache.clear();
  inflightRequests.clear();
}

/**
 * Resilient fetch helper that handles non-200 responses, network failures,
 * and JSON parse errors gracefully without crashing the UI.
 */
async function safeFetchJson<T>(url: string, options?: RequestInit, fallback: T = null as unknown as T): Promise<T> {
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      console.warn(`[CineNOVA API] HTTP ${res.status} on ${url}`);
      return fallback;
    }
    return await res.json();
  } catch (err) {
    console.error(`[CineNOVA API] Network error on ${url}:`, err);
    return fallback;
  }
}

/**
 * Deduplicates concurrent identical requests and serves cached results on navigation.
 * Only caches non-fallback responses from the active configuration epoch.
 */
async function cachedFetchJson<T>(
  cacheKey: string,
  url: string,
  options?: RequestInit,
  fallback: T = null as unknown as T,
  shouldCache: (val: T) => boolean = (val) => val !== null && val !== undefined
): Promise<T> {
  const requestEpoch = cacheEpoch;
  const cached = getCached<T>(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  const existing = inflightRequests.get(cacheKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const fetchOptions: RequestInit | undefined =
    requestEpoch > 0 && !options?.cache
      ? { ...options, cache: 'no-store' }
      : options;

  const reqPromise = (async () => {
    try {
      const res = await fetch(url, fetchOptions);
      if (!res.ok) {
        console.warn(`[CineNOVA API] HTTP ${res.status} on ${url}`);
        return fallback;
      }
      const data = (await res.json()) as T;
      if (requestEpoch === cacheEpoch && shouldCache(data)) {
        setCached(cacheKey, data);
      }
      return data;
    } catch (err) {
      console.error(`[CineNOVA API] Network error on ${url}:`, err);
      return fallback;
    } finally {
      if (requestEpoch === cacheEpoch) {
        inflightRequests.delete(cacheKey);
      }
    }
  })();

  inflightRequests.set(cacheKey, reqPromise);
  return reqPromise;
}

export const api = {
  async getHealth(): Promise<SystemHealth> {
    const data = await safeFetchJson<SystemHealth | null>(`${API_BASE}/health`, undefined, null);
    if (!data) throw new Error('Failed to fetch system health');
    return data;
  },

  async updateTmdbKey(apiKey: string): Promise<{ configured: boolean; message: string }> {
    const data = await safeFetchJson<{ configured: boolean; message: string } | null>(
      `${API_BASE}/config/tmdb-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: apiKey }),
      },
      null
    );
    if (!data) throw new Error('Failed to update TMDB key');
    clearApiCache();
    return data;
  },

  // TMDB proxy methods
  async getTrending(mediaType: 'all' | 'movie' | 'tv' = 'all', timeWindow: 'day' | 'week' = 'day', page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/trending?media_type=${mediaType}&time_window=${timeWindow}&page=${page}`;
    const data = await cachedFetchJson<{ results?: Movie[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return data.results || [];
  },

  async getPopularMovies(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/popular-movies?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
  },

  async getPopularTV(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/popular-tv?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
  },

  async getTopRated(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/top-rated?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
  },

  async getUpcoming(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/upcoming?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
  },

  async getBollywood(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/bollywood?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
  },

  async getKoreanDramas(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/korean-dramas?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'tv' }));
  },

  async getKoreanMovies(page = 1): Promise<Movie[]> {
    const url = `${API_BASE}/tmdb/korean-movies?page=${page}`;
    const data = await cachedFetchJson<{ results?: any[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    return (data.results || []).map((m: any) => ({ ...m, media_type: 'movie' }));
  },

  async discover(params: {
    mediaType?: 'movie' | 'tv';
    genreId?: number;
    genreName?: string;
    year?: number;
    sortBy?: string;
    minRating?: number;
    language?: string;
    page?: number;
  }): Promise<{ results: Movie[]; total_pages?: number }> {
    const query = new URLSearchParams();
    if (params.mediaType) query.set('media_type', params.mediaType);
    if (params.genreId !== undefined && params.genreId !== null) query.set('genre_id', String(params.genreId));
    if (params.genreName) query.set('genre_name', params.genreName);
    if (params.year !== undefined && params.year !== null) query.set('year', String(params.year));
    if (params.sortBy) query.set('sort_by', params.sortBy);
    if (params.minRating !== undefined && params.minRating !== null) query.set('min_rating', String(params.minRating));
    if (params.language) query.set('language', params.language);
    if (params.page !== undefined && params.page !== null) query.set('page', String(params.page));

    const url = `${API_BASE}/tmdb/discover?${query.toString()}`;
    const data = await cachedFetchJson<{ results?: any[]; total_pages?: number; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [], total_pages: 1 },
      (d) => Boolean(d?.results?.length) && !d.is_fallback
    );
    const mediaType = params.mediaType || 'movie';
    const formatted = (data.results || []).map((m: any) => ({
      ...m,
      media_type: m.media_type || mediaType,
    }));
    return { results: formatted, total_pages: data.total_pages || 1 };
  },

  async search(query: string, mediaType: 'multi' | 'movie' | 'tv' = 'multi', page = 1): Promise<Movie[]> {
    if (!query.trim()) return [];
    const url = `${API_BASE}/tmdb/search?query=${encodeURIComponent(query)}&media_type=${mediaType}&page=${page}`;
    const data = await cachedFetchJson<{ results?: Movie[]; is_fallback?: boolean }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Array.isArray(d?.results) && !d.is_fallback
    );
    return data.results || [];
  },

  async getMovieDetail(id: number): Promise<MovieDetail | null> {
    const url = `${API_BASE}/tmdb/movie/${id}`;
    return cachedFetchJson<(MovieDetail & { is_fallback?: boolean }) | null>(
      url,
      url,
      undefined,
      null,
      (d) => Boolean(d) && !d?.is_fallback
    );
  },

  async getTVDetail(id: number): Promise<MovieDetail | null> {
    const url = `${API_BASE}/tmdb/tv/${id}`;
    return cachedFetchJson<(MovieDetail & { is_fallback?: boolean }) | null>(
      url,
      url,
      undefined,
      null,
      (d) => Boolean(d) && !d?.is_fallback
    );
  },

  // Pretrained AI Recommendation methods
  async recommendByMovie(title: string, topN = 12): Promise<Movie[]> {
    const url = `${API_BASE}/recommend/movie?title=${encodeURIComponent(title)}&top_n=${topN}`;
    const data = await cachedFetchJson<{ recommendations?: Movie[] }>(
      url,
      url,
      undefined,
      { recommendations: [] },
      (d) => Boolean(d?.recommendations?.length)
    );
    return data.recommendations || [];
  },

  async recommendByTags(query: string, topN = 12): Promise<Movie[]> {
    const url = `${API_BASE}/recommend/tags?query=${encodeURIComponent(query)}&top_n=${topN}`;
    const data = await cachedFetchJson<{ recommendations?: Movie[] }>(
      url,
      url,
      undefined,
      { recommendations: [] },
      (d) => Boolean(d?.recommendations?.length)
    );
    return data.recommendations || [];
  },

  async recommendPersonalized(titles: string[], topN = 12): Promise<Movie[]> {
    if (!titles.length) return [];
    const cacheKey = `personalized:${JSON.stringify([topN, [...titles].map((t) => t.trim()).sort()])}`;
    const url = `${API_BASE}/recommend/personalized`;
    const data = await cachedFetchJson<{ recommendations?: Movie[] }>(
      cacheKey,
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titles, top_n: topN }),
      },
      { recommendations: [] },
      (d) => Boolean(d?.recommendations?.length)
    );
    return data.recommendations || [];
  },

  async searchModelTitles(query: string, limit = 10): Promise<ModelSearchResult[]> {
    if (!query.trim()) return [];
    const url = `${API_BASE}/model/search?query=${encodeURIComponent(query)}&limit=${limit}`;
    const data = await cachedFetchJson<{ results?: ModelSearchResult[] }>(
      url,
      url,
      undefined,
      { results: [] },
      (d) => Array.isArray(d?.results)
    );
    return data.results || [];
  },
};
