import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sparkles, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { Movie } from '../types';
import { api } from '../services/api';
import { watchlistService } from '../services/watchlist';
import { HeroBanner } from '../components/HeroBanner';
import { MovieRow } from '../components/MovieRow';

interface HomePageProps {
  onSelectMovie: (movie: Movie) => void;
  onPlayTrailer: (movie: Movie) => void;
  onNavigateToAiStudio: () => void;
}

interface LazyDiscoveryRowProps {
  title: string;
  subtitle: string;
  fetcher: () => Promise<Movie[]>;
  onSelectMovie: (movie: Movie) => void;
}

const LazyDiscoveryRow: React.FC<LazyDiscoveryRowProps> = React.memo(({
  title,
  subtitle,
  fetcher,
  onSelectMovie,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasTriggeredRef = useRef(false);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '350px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible || hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;
    let mounted = true;

    fetcher()
      .then((res) => {
        if (mounted) setMovies(res);
      })
      .catch((err) => {
        console.error(`Failed to load ${title}`, err);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => { mounted = false; };
  }, [isVisible, fetcher, title]);

  return (
    <div ref={containerRef} className="min-h-[340px]">
      {isVisible ? (
        <MovieRow
          title={title}
          subtitle={subtitle}
          movies={movies}
          isLoading={isLoading}
          onSelectMovie={onSelectMovie}
        />
      ) : (
        <section className="py-6 sm:py-8 px-4 sm:px-8 max-w-7xl mx-auto w-full">
          <div className="mb-4">
            <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F3F0E9]">{title}</h3>
            <p className="text-xs sm:text-sm text-[#92949C] mt-1">{subtitle}</p>
          </div>
          <div className="flex gap-3.5 sm:gap-4 overflow-hidden pb-2 pt-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex-none w-[144px] sm:w-[172px] md:w-[192px] flex flex-col">
                <div className="aspect-[2/3] w-full rounded-xl bg-[#191B20] border border-[#252830]" />
                <div className="mt-2.5 px-0.5 space-y-1.5 min-h-[38px]">
                  <div className="h-3.5 bg-[#191B20] rounded w-3/4" />
                  <div className="h-3 bg-[#191B20] rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
});

LazyDiscoveryRow.displayName = 'LazyDiscoveryRow';

export const HomePage: React.FC<HomePageProps> = ({
  onSelectMovie,
  onPlayTrailer,
  onNavigateToAiStudio,
}) => {
  const [featuredMovies, setFeaturedMovies] = useState<Movie[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [trendingTime, setTrendingTime] = useState<'day' | 'week'>('day');
  const [aiRecommendations, setAiRecommendations] = useState<Movie[]>([]);
  const [aiSourceTitle, setAiSourceTitle] = useState<string>('Interstellar');
  const [aiLoading, setAiLoading] = useState(false);

  const [hollywoodMovies, setHollywoodMovies] = useState<Movie[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const aiSeededRef = useRef(false);

  const loadAiRecommendations = useCallback(async (seedTitle: string) => {
    setAiLoading(true);
    try {
      const watchlist = watchlistService.getWatchlist();
      if (watchlist.length > 0) {
        const titles = watchlist.map((m) => m.title || m.name || '').filter(Boolean);
        const recs = await api.recommendPersonalized(titles, 12);
        if (recs.length > 0) {
          setAiRecommendations(recs);
          setAiSourceTitle('Your Watchlist Taste Profile');
          return;
        }
      }

      const titleToQuery = seedTitle || 'Interstellar';
      const recs = await api.recommendByMovie(titleToQuery, 12);
      setAiRecommendations(recs);
      setAiSourceTitle(titleToQuery);
    } catch (e) {
      console.error('Error fetching AI recommendations', e);
    } finally {
      setAiLoading(false);
    }
  }, []);

  // Load above-the-fold Hero + Trending + Popular + AI row immediately
  useEffect(() => {
    let isMounted = true;
    async function loadPrimaryData() {
      try {
        const [trending, popular] = await Promise.all([
          api.getTrending('all', trendingTime),
          api.getPopularMovies(1)
        ]);
        if (!isMounted) return;

        setTrendingMovies(trending);
        setHollywoodMovies(popular);
        setLoadingInitial(false);

        const withBackdrops = trending.filter((m) => Boolean(m.backdrop_path || m.poster_path));
        const featured = withBackdrops.length > 0 ? withBackdrops : (trending.length > 0 ? trending : popular);
        setFeaturedMovies(featured.slice(0, 5));

        if (!aiSeededRef.current) {
          aiSeededRef.current = true;
          const topSeed = featured[0]?.title || featured[0]?.name || 'Interstellar';
          loadAiRecommendations(topSeed);
        }
      } catch (err) {
        console.error('Failed to load primary home data', err);
        if (isMounted) setLoadingInitial(false);
      }
    }

    loadPrimaryData();
    return () => { isMounted = false; };
  }, [trendingTime, loadAiRecommendations]);

  const handleRefreshAi = useCallback(() => {
    const candidates = ['Toy Story', 'Inception', 'The Dark Knight', 'Gladiator', 'Pulp Fiction', 'Avatar', 'Interstellar', 'The Matrix'];
    const randomSeed = candidates[Math.floor(Math.random() * candidates.length)];
    loadAiRecommendations(randomSeed);
  }, [loadAiRecommendations]);

  // Stable memoized fetchers for viewport-gated rows
  const fetchBollywood = useCallback(() => api.getBollywood(1), []);
  const fetchTopRated = useCallback(() => api.getTopRated(1), []);
  const fetchPopularTV = useCallback(() => api.getPopularTV(1), []);
  const fetchKDramas = useCallback(() => api.getKoreanDramas(1), []);
  const fetchKMovies = useCallback(() => api.getKoreanMovies(1), []);
  const fetchSciFi = useCallback(() => api.discover({ genreId: 878, genreName: 'Science Fiction' }).then((r) => r.results || []), []);
  const fetchAction = useCallback(() => api.discover({ genreId: 28, genreName: 'Action' }).then((r) => r.results || []), []);
  const fetchThriller = useCallback(() => api.discover({ genreId: 53, genreName: 'Thriller' }).then((r) => r.results || []), []);
  const fetchRomance = useCallback(() => api.discover({ genreId: 10749, genreName: 'Romance' }).then((r) => r.results || []), []);
  const fetchHorror = useCallback(() => api.discover({ genreId: 27, genreName: 'Horror' }).then((r) => r.results || []), []);
  const fetchComedy = useCallback(() => api.discover({ genreId: 35, genreName: 'Comedy' }).then((r) => r.results || []), []);
  const fetchAnimation = useCallback(() => api.discover({ genreId: 16, genreName: 'Animation' }).then((r) => r.results || []), []);

  return (
    <div className="flex flex-col min-h-screen bg-[#101114]">
      {/* Featured Cinematic Hero */}
      <HeroBanner
        featuredMovies={featuredMovies}
        onSelectMovie={onSelectMovie}
        onPlayTrailer={onPlayTrailer}
      />

      {/* Editorial AI Curated Showcase */}
      <section className="relative mt-6 sm:mt-10 pb-2">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="p-5 sm:p-7 rounded-2xl bg-[#15171C] border border-[#252830] shadow-xl shadow-black/30">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#252830]">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#191B20] border border-[#D6A85F]/30 flex items-center justify-center flex-none mt-0.5 sm:mt-0">
                  <Sparkles className="w-5 h-5 text-[#D6A85F]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#D6A85F]">
                      Curated Intelligence
                    </span>
                    <span className="text-[#686B75]">•</span>
                    <span className="text-[11px] text-[#92949C]">45,447-Film Similarity Model</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#F3F0E9] tracking-tight mt-0.5">
                    Recommended For You
                  </h2>
                  <p className="text-xs text-[#92949C] mt-0.5">
                    Seeded from <strong className="text-[#D6A85F] font-medium">{aiSourceTitle}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  onClick={handleRefreshAi}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#191B20] hover:bg-[#202229] text-xs font-medium text-[#F3F0E9] transition-colors duration-200 border border-[#252830] hover:border-[#353944] disabled:opacity-45"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#92949C] ${aiLoading ? 'animate-spin text-[#D6A85F]' : ''}`} />
                  Regenerate
                </button>
                <button
                  onClick={onNavigateToAiStudio}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-xs font-semibold text-[#101114] transition-colors duration-200"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  AI Studio
                </button>
              </div>
            </div>

            <MovieRow
              title=""
              movies={aiRecommendations}
              isLoading={aiLoading}
              onSelectMovie={onSelectMovie}
              isAiRow={true}
              prioritizeImages={true}
            />
          </div>
        </div>
      </section>

      {/* Row 1: Trending Now with Day/Week Toggle */}
      <MovieRow
        title="Trending Now"
        subtitle="Most watched titles across the global catalog"
        movies={trendingMovies}
        isLoading={loadingInitial}
        onSelectMovie={onSelectMovie}
        prioritizeImages={true}
        rightAction={
          <div className="flex items-center bg-[#15171C] rounded-lg p-0.5 border border-[#252830] text-xs font-medium">
            <button
              onClick={() => setTrendingTime('day')}
              className={`px-3 py-1 rounded-md transition-all duration-200 ${
                trendingTime === 'day'
                  ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                  : 'text-[#92949C] hover:text-[#F3F0E9]'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => setTrendingTime('week')}
              className={`px-3 py-1 rounded-md transition-all duration-200 ${
                trendingTime === 'week'
                  ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                  : 'text-[#92949C] hover:text-[#F3F0E9]'
              }`}
            >
              This Week
            </button>
          </div>
        }
      />

      {/* Row 2: Popular Hollywood */}
      <MovieRow
        title="Popular Hollywood"
        subtitle="Blockbusters leading the worldwide box office"
        movies={hollywoodMovies}
        isLoading={loadingInitial}
        onSelectMovie={onSelectMovie}
      />

      {/* Below-the-fold Viewport-Gated Rows */}
      <LazyDiscoveryRow
        title="Bollywood Hits"
        subtitle="Iconic Hindi cinema, high-energy dramas, and Indian blockbusters"
        fetcher={fetchBollywood}
        onSelectMovie={onSelectMovie}
      />

      <div className="bg-[#15171C]/60 border-y border-[#252830]/70 py-2 my-2">
        <LazyDiscoveryRow
          title="Top Rated Masterpieces"
          subtitle="Critically acclaimed cinema with highest audience praise"
          fetcher={fetchTopRated}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Popular TV Series & Bingeable Hits"
          subtitle="Top serials, limited series, and streaming sensations"
          fetcher={fetchPopularTV}
          onSelectMovie={onSelectMovie}
        />
      </div>

      <LazyDiscoveryRow
        title="Korean Dramas (K-Dramas)"
        subtitle="Romantic storylines, emotional twists, and sensational Korean series"
        fetcher={fetchKDramas}
        onSelectMovie={onSelectMovie}
      />

      <LazyDiscoveryRow
        title="Korean Cinema & Thrillers"
        subtitle="Groundbreaking auteur cinema and intense Korean feature films"
        fetcher={fetchKMovies}
        onSelectMovie={onSelectMovie}
      />

      <div className="bg-[#15171C]/60 border-t border-[#252830]/70 pt-2 pb-10 mt-2">
        <LazyDiscoveryRow
          title="Sci-Fi & Cyberpunk Frontiers"
          subtitle="Time loops, alternate dimensions, and distant galaxies"
          fetcher={fetchSciFi}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Action & Adrenaline"
          subtitle="Explosive spectacles, martial arts, and epic quests"
          fetcher={fetchAction}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Thriller & Suspense"
          subtitle="Psychological tension, unexpected twists, and high stakes"
          fetcher={fetchThriller}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Romance & Heartfelt Stories"
          subtitle="Passionate encounters, romantic comedies, and heartfelt journeys"
          fetcher={fetchRomance}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Horror Nights"
          subtitle="Supernatural terror and atmospheric psychological nightmares"
          fetcher={fetchHorror}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Comedy Club"
          subtitle="Laugh-out-loud favorites and witty banter"
          fetcher={fetchComedy}
          onSelectMovie={onSelectMovie}
        />

        <LazyDiscoveryRow
          title="Anime & Animated Universes"
          subtitle="Visually stunning animation, anime masterworks, and family epics"
          fetcher={fetchAnimation}
          onSelectMovie={onSelectMovie}
        />
      </div>
    </div>
  );
};
