import React, { useState, useEffect } from 'react';
import { Bookmark, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import type { Movie } from '../types';
import { watchlistService } from '../services/watchlist';
import { api } from '../services/api';
import { MovieCard } from '../components/MovieCard';
import { MovieRow } from '../components/MovieRow';

interface MyListPageProps {
  onSelectMovie: (movie: Movie) => void;
  onNavigateHome: () => void;
  onNavigateAiStudio: () => void;
}

export const MyListPage: React.FC<MyListPageProps> = ({
  onSelectMovie,
  onNavigateHome,
  onNavigateAiStudio
}) => {
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [filter, setFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [personalizedRecs, setPersonalizedRecs] = useState<Movie[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  const loadList = () => {
    setWatchlist(watchlistService.getWatchlist());
  };

  useEffect(() => {
    loadList();
    const unsubscribe = watchlistService.subscribe(loadList);
    return unsubscribe;
  }, []);

  const handleGenerateTasteRecs = async () => {
    if (watchlist.length === 0) return;
    setLoadingRecs(true);
    try {
      const titles = watchlist.map((m) => m.title || m.name || '').filter(Boolean);
      const recs = await api.recommendPersonalized(titles, 12);
      setPersonalizedRecs(recs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRecs(false);
    }
  };

  const filteredMovies = watchlist.filter((m) => {
    if (filter === 'all') return true;
    const isTv = m.media_type === 'tv' || Boolean(m.first_air_date);
    return filter === 'tv' ? isTv : !isTv;
  });

  return (
    <div className="pt-24 pb-24 px-4 sm:px-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F3F0E9] tracking-tight flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-[#D6A85F]" />
            My List &amp; Watchlist
          </h1>
          <p className="text-xs sm:text-sm text-[#92949C] mt-1">
            {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} saved to your private CineNOVA watchlist.
          </p>
        </div>

        {/* Action Button: AI Taste Engine */}
        {watchlist.length > 0 && (
          <button
            onClick={handleGenerateTasteRecs}
            disabled={loadingRecs}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] font-semibold text-xs sm:text-sm transition-colors duration-200 self-start sm:self-auto disabled:opacity-45"
          >
            {loadingRecs ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Get AI Recommendations from My List
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      {watchlist.length > 0 && (
        <div className="flex items-center gap-2 mb-8">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
              filter === 'all'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                : 'bg-[#15171C] text-[#92949C] hover:text-[#F3F0E9] border-[#252830]'
            }`}
          >
            All Titles ({watchlist.length})
          </button>
          <button
            onClick={() => setFilter('movie')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
              filter === 'movie'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                : 'bg-[#15171C] text-[#92949C] hover:text-[#F3F0E9] border-[#252830]'
            }`}
          >
            Movies
          </button>
          <button
            onClick={() => setFilter('tv')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
              filter === 'tv'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                : 'bg-[#15171C] text-[#92949C] hover:text-[#F3F0E9] border-[#252830]'
            }`}
          >
            Series
          </button>
        </div>
      )}

      {/* Grid of Saved Movies */}
      {filteredMovies.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 mb-12">
          {filteredMovies.map((movie) => (
            <MovieCard
              key={`${movie.id || movie.tmdb_id}-${movie.title || movie.name}`}
              movie={movie}
              onSelect={onSelectMovie}
            />
          ))}
        </div>
      ) : watchlist.length > 0 ? (
        <div className="text-center py-16 text-[#92949C] bg-[#15171C] rounded-2xl border border-[#252830]">
          No {filter === 'tv' ? 'series' : 'movies'} saved in your list.
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-20 bg-[#15171C] rounded-2xl border border-[#252830] max-w-2xl mx-auto p-8 mb-12 shadow-xl shadow-black/25">
          <div className="w-14 h-14 rounded-xl bg-[#191B20] border border-[#252830] flex items-center justify-center text-[#D6A85F] mx-auto mb-4">
            <Bookmark className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#F3F0E9] mb-2">Your Watchlist is Empty</h2>
          <p className="text-xs sm:text-sm text-[#92949C] max-w-md mx-auto mb-6 leading-relaxed">
            Start saving films and series to curate your private library. CineNOVA&apos;s engine will analyze your taste and surface tailored recommendations.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] font-semibold text-xs sm:text-sm transition-colors duration-200"
            >
              Browse Trending Titles <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onNavigateAiStudio}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#191B20] hover:bg-[#202229] text-[#F3F0E9] font-medium text-xs sm:text-sm border border-[#252830] hover:border-[#353944] transition-colors duration-200"
            >
              <Sparkles className="w-4 h-4 text-[#D6A85F]" /> Open AI Studio
            </button>
          </div>
        </div>
      )}

      {/* Model-Generated Taste Profile Row */}
      {(loadingRecs || personalizedRecs.length > 0) && (
        <div className="mt-8 pt-4 border-t border-[#252830]">
          <MovieRow
            title="AI Recommended for You Based on Your Watchlist"
            subtitle="Pretrained model composite taste vector calculation"
            movies={personalizedRecs}
            isLoading={loadingRecs}
            onSelectMovie={onSelectMovie}
            isAiRow={true}
          />
        </div>
      )}
    </div>
  );
};
