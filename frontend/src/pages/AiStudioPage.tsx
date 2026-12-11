import React, { useState, useEffect } from 'react';
import { Sparkles, Search, Film, Tag, Bookmark, Loader2, CheckCircle2, Info, X } from 'lucide-react';
import type { Movie, ModelSearchResult } from '../types';
import { api } from '../services/api';
import { watchlistService } from '../services/watchlist';
import { MovieCard } from '../components/MovieCard';

interface AiStudioPageProps {
  onSelectMovie: (movie: Movie) => void;
}

export const AiStudioPage: React.FC<AiStudioPageProps> = ({ onSelectMovie }) => {
  const [activeMode, setActiveMode] = useState<'movie' | 'mood' | 'watchlist'>('movie');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ModelSearchResult[]>([]);
  const [selectedMovieTitle, setSelectedMovieTitle] = useState('Inception');
  const [isSearchingTitles, setIsSearchingTitles] = useState(false);

  const [selectedVibe, setSelectedVibe] = useState('Mind-Bending Psychological Sci-Fi');
  const [customVibe, setCustomVibe] = useState('');

  const [watchlistTitles, setWatchlistTitles] = useState<string[]>([]);

  const [recommendations, setRecommendations] = useState<Movie[]>([]);
  const [lastQueryLabel, setLastQueryLabel] = useState('Inception');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const quickSeedTitles = ['Inception', 'Interstellar', 'The Dark Knight', 'Parasite', 'Spirited Away'];

  const curatedVibes = [
    'Mind-Bending Psychological Sci-Fi',
    'Dark Gritty Neo-Noir Crime Mystery',
    'Heartwarming Coming-of-Age Roadtrip',
    'Fast-Paced High Stakes Heist Thriller',
    'Atmospheric Supernatural Cosmic Horror',
    'Epic Historical Warfare & Swordplay',
    'Whimsical Romantic Comedy in Big City',
    'Cyberpunk Dystopian Future Revolution'
  ];

  useEffect(() => {
    const list = watchlistService.getWatchlist();
    const titles = list.map((m) => m.title || m.name || '').filter(Boolean);
    setWatchlistTitles(titles);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingTitles(true);
      try {
        const res = await api.searchModelTitles(searchQuery, 8);
        setSearchResults(res);
      } catch (e) {
        console.error(e);
      } finally {
        setIsSearchingTitles(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    handleRunRecommendations('Inception', 'movie');
  }, []);

  const handleRunRecommendations = async (inputTitle?: string, modeOverride?: 'movie' | 'mood' | 'watchlist') => {
    const mode = modeOverride || activeMode;
    setIsLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      let recs: Movie[] = [];
      if (mode === 'movie') {
        const title = inputTitle || selectedMovieTitle;
        if (!title.trim()) {
          setError('Please select or enter a movie title.');
          setIsLoading(false);
          return;
        }
        setLastQueryLabel(title);
        recs = await api.recommendByMovie(title, 15);
      } else if (mode === 'mood') {
        const prompt = customVibe.trim() || selectedVibe;
        setLastQueryLabel(prompt);
        recs = await api.recommendByTags(prompt, 15);
      } else if (mode === 'watchlist') {
        if (watchlistTitles.length === 0) {
          setError('Your My List is currently empty. Add movies to your list first.');
          setIsLoading(false);
          return;
        }
        setLastQueryLabel('Your Watchlist Taste Profile');
        recs = await api.recommendPersonalized(watchlistTitles, 15);
      }

      setRecommendations(recs);
      if (recs.length === 0) {
        setError('No direct matches found in the 45,447 catalog. Try adjusting your query.');
      }
    } catch (err: any) {
      setError(err.message || 'Error executing recommendation inference');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-24 pb-24 px-4 sm:px-8 max-w-7xl mx-auto w-full">
      {/* Studio Header */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#191B20] border border-[#252830] text-[#D6A85F] text-[11px] font-semibold tracking-[0.14em] uppercase mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          Pretrained Model Studio
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F3F0E9] tracking-tight leading-tight">
          Find Your Next <span className="text-[#D6A85F]">Obsession</span>
        </h1>
        <p className="text-sm text-[#92949C] mt-3 leading-relaxed">
          Powered by CineNOVA&apos;s TF-IDF cosine-similarity engine across 45,447 international films. Pure thematic correlation.
        </p>

        {/* Mode Selector */}
        <div className="flex flex-wrap justify-center gap-1.5 mt-7 p-1 bg-[#15171C] border border-[#252830] rounded-xl max-w-md mx-auto">
          <button
            onClick={() => setActiveMode('movie')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${
              activeMode === 'movie'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                : 'text-[#92949C] hover:text-[#F3F0E9]'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            By Movie
          </button>
          <button
            onClick={() => setActiveMode('mood')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${
              activeMode === 'mood'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                : 'text-[#92949C] hover:text-[#F3F0E9]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            By Mood
          </button>
          <button
            onClick={() => setActiveMode('watchlist')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${
              activeMode === 'watchlist'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                : 'text-[#92949C] hover:text-[#F3F0E9]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            My List ({watchlistTitles.length})
          </button>
        </div>
      </div>

      {/* Control Panel by Mode */}
      <div className="max-w-3xl mx-auto mb-12 p-5 sm:p-6 rounded-2xl bg-[#15171C] border border-[#252830] shadow-xl shadow-black/30">
        {activeMode === 'movie' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="studio-movie-search" className="block text-xs font-medium text-[#92949C] mb-2">
                Select a Seed Film (45,447 Titles Indexed)
              </label>
              <div className="relative">
                <input
                  id="studio-movie-search"
                  type="text"
                  placeholder="Search catalog title (e.g. Inception, Interstellar, The Godfather)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setSearchResults([]);
                  }}
                  className="w-full pl-10 pr-10 py-3 rounded-lg bg-[#191B20] border border-[#252830] text-[#F3F0E9] placeholder-[#686B75] text-sm focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
                />
                <Search className="w-4 h-4 text-[#92949C] absolute left-3.5 top-3.5" />
                {isSearchingTitles ? (
                  <Loader2 className="w-4 h-4 text-[#D6A85F] absolute right-3.5 top-3.5 animate-spin" />
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setSearchResults([]); }}
                    aria-label="Clear title search"
                    className="absolute right-3 top-3 p-0.5 rounded text-[#92949C] hover:text-[#F3F0E9]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : null}
              </div>

              {/* Quick Seed Suggestions */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                <span className="text-[11px] text-[#686B75] mr-1">Quick seeds:</span>
                {quickSeedTitles.map((seed) => (
                  <button
                    key={seed}
                    type="button"
                    onClick={() => {
                      setSelectedMovieTitle(seed);
                      setSearchQuery('');
                      setSearchResults([]);
                      handleRunRecommendations(seed, 'movie');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors duration-150 ${
                      selectedMovieTitle === seed
                        ? 'bg-[#D6A85F]/15 border-[#D6A85F]/50 text-[#D6A85F]'
                        : 'bg-[#191B20] border-[#252830] text-[#92949C] hover:text-[#F3F0E9] hover:border-[#353944]'
                    }`}
                  >
                    {seed}
                  </button>
                ))}
              </div>

              {/* Autocomplete Dropdown */}
              {searchResults.length > 0 && (
                <div className="mt-2 p-1.5 bg-[#202229] border border-[#252830] rounded-xl shadow-2xl max-h-56 overflow-y-auto space-y-0.5">
                  {searchResults.map((res) => (
                    <button
                      key={res.index}
                      type="button"
                      onClick={() => {
                        setSelectedMovieTitle(res.title);
                        setSearchQuery('');
                        setSearchResults([]);
                        handleRunRecommendations(res.title, 'movie');
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#191B20] flex items-center justify-between gap-3 text-xs text-[#F3F0E9] transition-colors duration-150"
                    >
                      <span className="font-medium truncate">{res.title}</span>
                      <span className="text-[10px] text-[#D6A85F] font-mono truncate max-w-[45%]">{res.genres}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Title Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#191B20] border border-[#252830]">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#92949C]">Active Seed:</span>
                <span className="font-semibold text-[#D6A85F] text-sm">{selectedMovieTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => handleRunRecommendations(selectedMovieTitle, 'movie')}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] text-xs font-semibold transition-colors duration-200 disabled:opacity-45"
              >
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Generate Recommendations
              </button>
            </div>
          </div>
        )}

        {activeMode === 'mood' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunRecommendations(undefined, 'mood');
            }}
            className="space-y-5"
          >
            <div>
              <label className="block text-xs font-medium text-[#92949C] mb-2">
                Pick a Curated Cinematic Vibe
              </label>
              <div className="flex flex-wrap gap-2">
                {curatedVibes.map((vibe) => (
                  <button
                    type="button"
                    key={vibe}
                    onClick={() => {
                      setSelectedVibe(vibe);
                      setCustomVibe('');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                      selectedVibe === vibe && !customVibe
                        ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                        : 'bg-[#191B20] text-[#92949C] hover:text-[#F3F0E9] hover:bg-[#202229] border-[#252830]'
                    }`}
                  >
                    {vibe}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="studio-mood-input" className="block text-xs font-medium text-[#92949C] mb-1.5">
                Or Enter Custom Themes / Plot Keywords
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="studio-mood-input"
                  type="text"
                  placeholder="e.g. artificial intelligence consciousness space lonely..."
                  value={customVibe}
                  onChange={(e) => setCustomVibe(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#191B20] border border-[#252830] text-[#F3F0E9] placeholder-[#686B75] text-sm focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-5 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] text-xs font-semibold transition-colors duration-200 disabled:opacity-45 flex items-center justify-center gap-2"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  Vectorize &amp; Match
                </button>
              </div>
            </div>
          </form>
        )}

        {activeMode === 'watchlist' && (
          <div className="space-y-4 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-[#F3F0E9]">
                  Composite Taste Profile ({watchlistTitles.length} Saved Films)
                </h4>
                <p className="text-xs text-[#92949C] mt-0.5">
                  Blends the thematic vectors of every film on your watchlist into a unified recommendation profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRunRecommendations(undefined, 'watchlist')}
                disabled={isLoading || watchlistTitles.length === 0}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] text-xs font-semibold transition-colors duration-200 disabled:opacity-45"
              >
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Analyze My Watchlist
              </button>
            </div>

            {watchlistTitles.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {watchlistTitles.map((t, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#191B20] text-[#F3F0E9] border border-[#252830] flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3 h-3 text-[#D6A85F]" />
                    {t}
                  </span>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-[#191B20] border border-[#252830] text-center">
                <Info className="w-5 h-5 text-[#D6A85F] mx-auto mb-2" />
                <p className="text-xs text-[#92949C] leading-relaxed">
                  You have not added any titles to My List yet. Save a few films from Home or Search, then return here to generate personalized recommendations.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Results Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#252830] pb-3.5">
          <div>
            <h3 className="text-xl font-bold text-[#F3F0E9] tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D6A85F]" />
              Recommendation Results
            </h3>
            <p className="text-xs text-[#92949C] mt-0.5">
              Ranked by cosine similarity against <span className="text-[#F3F0E9] font-medium">{lastQueryLabel}</span>
            </p>
          </div>
          {recommendations.length > 0 && (
            <span className="text-xs font-mono text-[#D6A85F] bg-[#191B20] px-3 py-1 rounded-md border border-[#252830] self-start sm:self-auto">
              {recommendations.length} MATCHES
            </span>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-sm text-center">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex flex-col animate-pulse">
                <div className="aspect-[2/3] w-full rounded-xl bg-[#191B20] border border-[#252830]" />
                <div className="mt-2.5 px-0.5 space-y-1.5 min-h-[76px]">
                  <div className="h-3.5 bg-[#191B20] rounded w-3/4" />
                  <div className="h-3 bg-[#191B20] rounded w-1/2" />
                  <div className="h-6 bg-[#191B20] rounded w-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : recommendations.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
            {recommendations.map((movie) => (
              <MovieCard
                key={movie.id || movie.tmdb_id || movie.title}
                movie={movie}
                onSelect={onSelectMovie}
                showAiBadge={true}
                showExpandedReason={true}
              />
            ))}
          </div>
        ) : hasSearched && !error ? (
          <div className="text-center py-12 text-[#92949C] bg-[#15171C] rounded-2xl border border-[#252830]">
            No recommendations generated. Try another seed movie or keyword.
          </div>
        ) : null}
      </div>
    </div>
  );
};
