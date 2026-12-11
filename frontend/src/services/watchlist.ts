import type { Movie } from '../types';

const WATCHLIST_STORAGE_KEY = 'cinenova_watchlist_v1';

let cachedWatchlist: Movie[] | null = null;
let cachedWatchlistIds: Set<number> | null = null;

function syncCacheFromStorage(): Movie[] {
  try {
    const data = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!data) {
      cachedWatchlist = [];
      cachedWatchlistIds = new Set();
      return cachedWatchlist;
    }
    const parsed = JSON.parse(data);
    cachedWatchlist = Array.isArray(parsed) ? parsed : [];
  } catch {
    cachedWatchlist = [];
  }
  cachedWatchlistIds = new Set(
    cachedWatchlist
      .map((item) => item.id || item.tmdb_id)
      .filter((id): id is number => typeof id === 'number' && id > 0)
  );
  return cachedWatchlist;
}

function updateCache(list: Movie[]): void {
  cachedWatchlist = list;
  cachedWatchlistIds = new Set(
    list
      .map((item) => item.id || item.tmdb_id)
      .filter((id): id is number => typeof id === 'number' && id > 0)
  );
  localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('cinenova_watchlist_updated'));
}

export const watchlistService = {
  getWatchlist(): Movie[] {
    if (cachedWatchlist !== null) return cachedWatchlist;
    return syncCacheFromStorage();
  },

  addToWatchlist(movie: Movie): boolean {
    const list = this.getWatchlist();
    const movieKey = movie.id || movie.tmdb_id;
    if (!movieKey) return false;

    if (!this.isInWatchlist(movieKey)) {
      const updated = [movie, ...list];
      updateCache(updated);
      return true;
    }
    return false;
  },

  removeFromWatchlist(id: number): boolean {
    const list = this.getWatchlist();
    const updated = list.filter((item) => (item.id || item.tmdb_id) !== id);
    updateCache(updated);
    return true;
  },

  toggleWatchlist(movie: Movie): boolean {
    const movieKey = movie.id || movie.tmdb_id;
    if (!movieKey) return false;
    if (this.isInWatchlist(movieKey)) {
      this.removeFromWatchlist(movieKey);
      return false;
    } else {
      this.addToWatchlist(movie);
      return true;
    }
  },

  isInWatchlist(id: number): boolean {
    if (cachedWatchlistIds === null) {
      syncCacheFromStorage();
    }
    return cachedWatchlistIds!.has(id);
  },

  subscribe(callback: () => void): () => void {
    const localHandler = () => callback();
    const storageHandler = (e: StorageEvent) => {
      if (e.key === WATCHLIST_STORAGE_KEY || e.key === null) {
        syncCacheFromStorage();
        callback();
      }
    };
    window.addEventListener('cinenova_watchlist_updated', localHandler);
    window.addEventListener('storage', storageHandler);
    return () => {
      window.removeEventListener('cinenova_watchlist_updated', localHandler);
      window.removeEventListener('storage', storageHandler);
    };
  }
};
