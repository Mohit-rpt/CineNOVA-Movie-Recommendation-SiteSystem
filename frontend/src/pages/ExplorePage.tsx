import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, RotateCcw, Loader2, ChevronDown } from 'lucide-react';
import type { Movie } from '../types';
import { api } from '../services/api';
import { MovieCard } from '../components/MovieCard';

interface ExplorePageProps {
  onSelectMovie: (movie: Movie) => void;
  initialMediaType?: 'movie' | 'tv';
}

export const ExplorePage: React.FC<ExplorePageProps> = ({
  onSelectMovie,
  initialMediaType = 'movie',
}) => {
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>(initialMediaType);
  const [selectedGenreId, setSelectedGenreId] = useState<number | undefined>(undefined);
  const [selectedGenreName, setSelectedGenreName] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number | undefined>(undefined);
  const [selectedSort, setSelectedSort] = useState('popularity.desc');
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');

  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setMediaType(initialMediaType);
  }, [initialMediaType]);

  const genres = [
    { id: 28, name: 'Action' },
    { id: 12, name: 'Adventure' },
    { id: 16, name: 'Animation' },
    { id: 35, name: 'Comedy' },
    { id: 80, name: 'Crime' },
    { id: 18, name: 'Drama' },
    { id: 14, name: 'Fantasy' },
    { id: 27, name: 'Horror' },
    { id: 9648, name: 'Mystery' },
    { id: 10749, name: 'Romance' },
    { id: 878, name: 'Sci-Fi' },
    { id: 53, name: 'Thriller' }
  ];

  const languages = [
    { code: '', label: 'All Languages' },
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'Hindi (Bollywood)' },
    { code: 'ko', label: 'Korean' },
    { code: 'ja', label: 'Japanese' },
    { code: 'es', label: 'Spanish' },
    { code: 'fr', label: 'French' }
  ];

  const sortOptions = [
    { value: 'popularity.desc', label: 'Most Popular' },
    { value: 'vote_average.desc', label: 'Top Rated' },
    { value: 'primary_release_date.desc', label: 'Newest Releases' }
  ];

  const years = [2025, 2024, 2023, 2022, 2020, 2015, 2010, 2000, 1990];

  const fetchExploreMovies = async (targetPage = 1, append = false) => {
    if (targetPage === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await api.discover({
        mediaType,
        genreId: selectedGenreId,
        genreName: selectedGenreName,
        year: selectedYear,
        sortBy: selectedSort,
        minRating,
        language: selectedLanguage || undefined,
        page: targetPage
      });

      const items = res.results || [];
      if (append) {
        setMovies((prev) => [...prev, ...items]);
      } else {
        setMovies(items);
      }
      setHasMore(items.length >= 10);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchExploreMovies(1, false);
  }, [mediaType, selectedGenreId, selectedYear, selectedSort, minRating, selectedLanguage]);

  const handleClearFilters = () => {
    setSelectedGenreId(undefined);
    setSelectedGenreName('');
    setSelectedYear(undefined);
    setSelectedSort('popularity.desc');
    setMinRating(undefined);
    setSelectedLanguage('');
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchExploreMovies(nextPage, true);
  };

  const activeFilterCount =
    (selectedGenreId ? 1 : 0) +
    (selectedYear ? 1 : 0) +
    (minRating ? 1 : 0) +
    (selectedLanguage ? 1 : 0) +
    (selectedSort !== 'popularity.desc' ? 1 : 0);

  return (
    <div className="pt-24 pb-24 px-4 sm:px-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F3F0E9] tracking-tight flex items-center gap-2.5">
            <SlidersHorizontal className="w-6 h-6 text-[#D6A85F]" />
            Explore &amp; Filter
          </h1>
          <p className="text-xs sm:text-sm text-[#92949C] mt-1">
            Browse films and series by genre, rating, language, and release era.
          </p>
        </div>

        {/* Media Type Switcher */}
        <div className="flex items-center bg-[#15171C] p-1 rounded-xl border border-[#252830] self-start sm:self-auto">
          <button
            onClick={() => setMediaType('movie')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ${
              mediaType === 'movie'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                : 'text-[#92949C] hover:text-[#F3F0E9]'
            }`}
          >
            Movies
          </button>
          <button
            onClick={() => setMediaType('tv')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ${
              mediaType === 'tv'
                ? 'bg-[#D6A85F] text-[#101114] font-semibold'
                : 'text-[#92949C] hover:text-[#F3F0E9]'
            }`}
          >
            TV Series
          </button>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-[#15171C] border border-[#252830] rounded-2xl p-4 sm:p-6 mb-8 shadow-lg shadow-black/25">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {/* Sort By */}
          <div>
            <label htmlFor="explore-sort" className="block text-xs font-medium text-[#92949C] mb-1.5">
              Sort Order
            </label>
            <div className="relative">
              <select
                id="explore-sort"
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-lg bg-[#191B20] border border-[#252830] hover:border-[#353944] text-xs sm:text-sm text-[#F3F0E9] focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
              >
                {sortOptions.map((s) => (
                  <option key={s.value} value={s.value} className="bg-[#191B20] text-[#F3F0E9]">
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#92949C] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Language / Region */}
          <div>
            <label htmlFor="explore-lang" className="block text-xs font-medium text-[#92949C] mb-1.5">
              Language / Region
            </label>
            <div className="relative">
              <select
                id="explore-lang"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-lg bg-[#191B20] border border-[#252830] hover:border-[#353944] text-xs sm:text-sm text-[#F3F0E9] focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#191B20] text-[#F3F0E9]">
                    {l.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#92949C] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Release Year */}
          <div>
            <label htmlFor="explore-year" className="block text-xs font-medium text-[#92949C] mb-1.5">
              Release Year
            </label>
            <div className="relative">
              <select
                id="explore-year"
                value={selectedYear || ''}
                onChange={(e) => setSelectedYear(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-lg bg-[#191B20] border border-[#252830] hover:border-[#353944] text-xs sm:text-sm text-[#F3F0E9] focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
              >
                <option value="" className="bg-[#191B20] text-[#F3F0E9]">Any Year</option>
                {years.map((y) => (
                  <option key={y} value={y} className="bg-[#191B20] text-[#F3F0E9]">{y}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#92949C] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Minimum Rating */}
          <div>
            <label htmlFor="explore-rating" className="block text-xs font-medium text-[#92949C] mb-1.5">
              Minimum Rating
            </label>
            <div className="relative">
              <select
                id="explore-rating"
                value={minRating || ''}
                onChange={(e) => setMinRating(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-lg bg-[#191B20] border border-[#252830] hover:border-[#353944] text-xs sm:text-sm text-[#F3F0E9] focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
              >
                <option value="" className="bg-[#191B20] text-[#F3F0E9]">Any Rating</option>
                <option value="8.0" className="bg-[#191B20] text-[#F3F0E9]">8.0+ ★ Masterpieces</option>
                <option value="7.0" className="bg-[#191B20] text-[#F3F0E9]">7.0+ ★ Acclaimed</option>
                <option value="6.0" className="bg-[#191B20] text-[#F3F0E9]">6.0+ ★ Good</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#92949C] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {/* Genre Chips */}
        <div>
          <label className="block text-xs font-medium text-[#92949C] mb-2">Filter by Genre</label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setSelectedGenreId(undefined); setSelectedGenreName(''); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border active:scale-[0.98] ${
                selectedGenreId === undefined
                  ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                  : 'bg-[#191B20] text-[#92949C] hover:text-[#F3F0E9] hover:bg-[#202229] border-[#252830]'
              }`}
            >
              All Genres
            </button>
            {genres.map((g) => (
              <button
                key={g.id}
                onClick={() => {
                  setSelectedGenreId(g.id);
                  setSelectedGenreName(g.name);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border active:scale-[0.98] ${
                  selectedGenreId === g.id
                    ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                    : 'bg-[#191B20] text-[#92949C] hover:text-[#F3F0E9] hover:bg-[#202229] border-[#252830]'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Status & Reset */}
        <div className="flex items-center justify-between pt-3.5 mt-4 border-t border-[#252830]">
          <div className="text-xs text-[#92949C]">
            {activeFilterCount > 0 ? (
              <span>
                <strong className="text-[#D6A85F] font-medium">{activeFilterCount}</strong> active{' '}
                {activeFilterCount === 1 ? 'filter' : 'filters'}
                {selectedGenreName ? ` · ${selectedGenreName}` : ''}
                {selectedYear ? ` · ${selectedYear}` : ''}
                {minRating ? ` · ${minRating}+ ★` : ''}
              </span>
            ) : (
              <span>Showing top {mediaType === 'tv' ? 'series' : 'films'} across all genres</span>
            )}
          </div>
          <button
            onClick={handleClearFilters}
            disabled={activeFilterCount === 0}
            className="inline-flex items-center gap-1.5 text-xs text-[#92949C] hover:text-[#D6A85F] disabled:opacity-40 transition-colors duration-200"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset all filters
          </button>
        </div>
      </div>

      {/* Grid Results */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex flex-col animate-pulse">
              <div className="aspect-[2/3] w-full rounded-xl bg-[#191B20] border border-[#252830]" />
              <div className="mt-2.5 px-0.5 space-y-1.5 min-h-[38px]">
                <div className="h-3.5 bg-[#191B20] rounded w-3/4" />
                <div className="h-3 bg-[#191B20] rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : movies.length > 0 ? (
        <div className="space-y-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
            {movies.map((movie) => (
              <MovieCard
                key={`${movie.id || movie.tmdb_id}-${movie.title}`}
                movie={movie}
                onSelect={onSelectMovie}
              />
            ))}
          </div>

          {hasMore && (
            <div className="text-center pt-4">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-[#191B20] hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/50 text-[#F3F0E9] font-medium text-xs sm:text-sm transition-all duration-200 disabled:opacity-45"
              >
                {loadingMore ? <Loader2 className="w-4 h-4 animate-spin text-[#D6A85F]" /> : null}
                {loadingMore ? 'Loading...' : 'Load More Titles'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-20 bg-[#15171C] rounded-2xl border border-[#252830]">
          <p className="text-base font-semibold text-[#F3F0E9]">No titles match these filters.</p>
          <p className="text-xs text-[#92949C] mt-1">Try resetting or broadening your selection criteria.</p>
          <button
            onClick={handleClearFilters}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] text-xs font-semibold transition-colors duration-200"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
};
