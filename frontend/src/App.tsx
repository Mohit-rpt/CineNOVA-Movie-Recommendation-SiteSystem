import React, { useState, useEffect, Suspense, lazy } from 'react';
import type { Movie, VideoItem, SystemHealth } from './types';
import { api } from './services/api';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';

const ExplorePage = lazy(() => import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const AiStudioPage = lazy(() => import('./pages/AiStudioPage').then((m) => ({ default: m.AiStudioPage })));
const DetailPage = lazy(() => import('./pages/DetailPage').then((m) => ({ default: m.DetailPage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const MyListPage = lazy(() => import('./pages/MyListPage').then((m) => ({ default: m.MyListPage })));
const TrailerModal = lazy(() => import('./components/TrailerModal').then((m) => ({ default: m.TrailerModal })));
const TmdbKeyModal = lazy(() => import('./components/TmdbKeyModal').then((m) => ({ default: m.TmdbKeyModal })));

const RouteFallback: React.FC = () => (
  <div className="pt-28 pb-24 px-4 sm:px-8 max-w-7xl mx-auto w-full min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-[#252830] border-t-[#D6A85F] animate-spin" />
  </div>
);

const VALID_TABS = new Set(['home', 'explore', 'movies', 'series', 'ai-studio', 'search', 'my-list']);

function parseRouteFromLocation(): { tab: string; detailId: number | null; detailType: 'movie' | 'tv' | null } {
  const hash = window.location.hash.replace(/^#/, '').trim();
  if (hash.startsWith('movie-')) {
    const id = Number(hash.slice('movie-'.length));
    if (!Number.isNaN(id) && id > 0) {
      return { tab: 'home', detailId: id, detailType: 'movie' };
    }
  }
  if (hash.startsWith('tv-')) {
    const id = Number(hash.slice('tv-'.length));
    if (!Number.isNaN(id) && id > 0) {
      return { tab: 'series', detailId: id, detailType: 'tv' };
    }
  }
  if (VALID_TABS.has(hash)) {
    return { tab: hash, detailId: null, detailType: null };
  }
  return { tab: 'home', detailId: null, detailType: null };
}

export const App: React.FC = () => {
  const initialRoute = parseRouteFromLocation();
  const initialHistoryMovie = (window.history.state?.movie as Movie | undefined) || null;

  const [currentTab, setCurrentTab] = useState<string>(initialRoute.tab);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(initialHistoryMovie);
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);
  const [trailerVideos, setTrailerVideos] = useState<VideoItem[]>([]);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [isTmdbModalOpen, setIsTmdbModalOpen] = useState(false);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);

  // Restore movie/TV detail on hard browser refresh when URL has #movie-<id> or #tv-<id>
  useEffect(() => {
    if (initialHistoryMovie || !initialRoute.detailId) return;
    let active = true;
    const id = initialRoute.detailId;
    const isTv = initialRoute.detailType === 'tv';

    (async () => {
      try {
        const data = isTv ? await api.getTVDetail(id) : await api.getMovieDetail(id);
        if (active && data) {
          setSelectedMovie({ ...data, media_type: isTv ? 'tv' : 'movie' });
        } else if (active && !isTv) {
          const tvData = await api.getTVDetail(id);
          if (active && tvData) {
            setSelectedMovie({ ...tvData, media_type: 'tv' });
          }
        }
      } catch {
        // Fallback stays on tab if lookup fails
      }
    })();

    return () => { active = false; };
  }, []);

  // Check backend health and TMDB status
  const checkHealth = async () => {
    try {
      const h = await api.getHealth();
      setSystemHealth(h);
    } catch (e) {
      console.warn('Backend health check error:', e);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  // Keyboard shortcut Cmd+K or Ctrl+K for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSelectedMovie(null);
        setCurrentTab('search');
        window.history.pushState({ tab: 'search', movie: null }, '', '#search');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Browser history & hash navigation support
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (e.state) {
        setCurrentTab(e.state.tab || 'home');
        setSelectedMovie(e.state.movie || null);
      } else {
        const parsed = parseRouteFromLocation();
        setCurrentTab(parsed.tab);
        setSelectedMovie(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (tab: string) => {
    setSelectedMovie(null);
    setCurrentTab(tab);
    window.history.pushState({ tab, movie: null }, '', `#${tab}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMovie = (movie: Movie) => {
    const isTv = movie.media_type === 'tv' || Boolean(movie.first_air_date);
    const id = movie.id || movie.tmdb_id;
    setSelectedMovie(movie);
    window.history.pushState(
      { tab: currentTab, movie },
      '',
      `#${isTv ? 'tv' : 'movie'}-${id}`
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromDetail = () => {
    setSelectedMovie(null);
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.history.replaceState({ tab: currentTab, movie: null }, '', `#${currentTab}`);
    }
  };

  const handlePlayTrailer = async (movie: Movie) => {
    setTrailerVideos([]);
    setTrailerLoading(true);
    setTrailerMovie(movie);
    const movieId = movie.id || movie.tmdb_id;
    if (movieId) {
      try {
        const isTv = movie.media_type === 'tv' || Boolean(movie.first_air_date);
        const detail = isTv ? await api.getTVDetail(movieId) : await api.getMovieDetail(movieId);
        setTrailerVideos(detail?.videos?.results || []);
      } catch {
        setTrailerVideos([]);
      } finally {
        setTrailerLoading(false);
      }
    } else {
      setTrailerVideos([]);
      setTrailerLoading(false);
    }
  };

  const handleCloseTrailer = () => {
    setTrailerMovie(null);
    setTrailerVideos([]);
    setTrailerLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#101114] text-[#F3F0E9] flex flex-col font-sans selection:bg-[#D6A85F] selection:text-[#101114]">
      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onNavigate={navigateTo}
        onOpenSearch={() => navigateTo('search')}
        onOpenTmdbModal={() => setIsTmdbModalOpen(true)}
        isTmdbConfigured={Boolean(systemHealth?.tmdb_configured)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          {selectedMovie ? (
            <DetailPage
              movie={selectedMovie}
              onBack={handleBackFromDetail}
              onSelectMovie={handleSelectMovie}
              onPlayTrailer={handlePlayTrailer}
            />
          ) : (
            <>
              {currentTab === 'home' && (
                <HomePage
                  onSelectMovie={handleSelectMovie}
                  onPlayTrailer={handlePlayTrailer}
                  onNavigateToAiStudio={() => navigateTo('ai-studio')}
                />
              )}

              {currentTab === 'explore' && (
                <ExplorePage
                  key="explore-movie"
                  onSelectMovie={handleSelectMovie}
                  initialMediaType="movie"
                />
              )}

              {currentTab === 'movies' && (
                <ExplorePage
                  key="tab-movies"
                  onSelectMovie={handleSelectMovie}
                  initialMediaType="movie"
                />
              )}

              {currentTab === 'series' && (
                <ExplorePage
                  key="tab-series"
                  onSelectMovie={handleSelectMovie}
                  initialMediaType="tv"
                />
              )}

              {currentTab === 'ai-studio' && (
                <AiStudioPage
                  onSelectMovie={handleSelectMovie}
                />
              )}

              {currentTab === 'search' && (
                <SearchPage
                  onSelectMovie={handleSelectMovie}
                />
              )}

              {currentTab === 'my-list' && (
                <MyListPage
                  onSelectMovie={handleSelectMovie}
                  onNavigateHome={() => navigateTo('home')}
                  onNavigateAiStudio={() => navigateTo('ai-studio')}
                />
              )}
            </>
          )}
        </Suspense>
      </main>

      {/* Footer */}
      <Footer />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        currentTab={currentTab}
        onNavigate={navigateTo}
        onOpenSearch={() => navigateTo('search')}
      />

      {/* Official Trailer Modal (lazy mounted when opened) */}
      {trailerMovie && (
        <Suspense fallback={null}>
          <TrailerModal
            isOpen={Boolean(trailerMovie)}
            onClose={handleCloseTrailer}
            title={trailerMovie?.title || trailerMovie?.name || ''}
            videos={trailerVideos}
            isLoading={trailerLoading}
          />
        </Suspense>
      )}

      {/* TMDB Key Settings Modal (lazy mounted when opened) */}
      {isTmdbModalOpen && (
        <Suspense fallback={null}>
          <TmdbKeyModal
            isOpen={isTmdbModalOpen}
            onClose={() => setIsTmdbModalOpen(false)}
            isConfigured={Boolean(systemHealth?.tmdb_configured)}
            onKeyUpdated={checkHealth}
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;
