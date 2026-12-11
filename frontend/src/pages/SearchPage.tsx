import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Film, TrendingUp } from 'lucide-react';
import type { Movie } from '../types';
import { api } from '../services/api';
import { MovieCard } from '../components/MovieCard';

interface SearchPageProps {
  onSelectMovie: (movie: Movie) => void;
  initialQuery?: string;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  onSelectMovie,
  initialQuery = ''
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [mediaFilter, setMediaFilter] = useState<'multi' | 'movie' | 'tv'>('multi');
  const [results, setResults] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const trendingSearches = [
    'Inception', 'Interstellar', 'Oppenheimer', 'Dune', 'Avengers',
    'Parasite', 'Spider-Man', 'Stranger Things', 'Squid Game', 'The Dark Knight'
  ];

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      setHasSearched(true);
      try {
        const data = await api.search(query.trim(), mediaFilter, 1);
        setResults(data);
      } catch (err) {
        console.error('Search error', err);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, mediaFilter]);

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    inputRef.current?.focus();
  };

  return (
    <div className="pt-24 pb-24 px-4 sm:px-8 max-w-7xl mx-auto w-full">
      {/* Search Bar Input */}
      <div className="max-w-3xl mx-auto mb-10">
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-[#D6A85F] absolute left-4 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search movies, series, titles, or actors..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-12 pr-12 py-3.5 sm:py-4 rounded-xl bg-[#15171C] border border-[#252830] text-[#F3F0E9] placeholder-[#686B75] text-sm sm:text-base focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] shadow-lg shadow-black/25 transition-colors duration-200"
          />
          {query && (
            <button
              onClick={handleClear}
              aria-label="Clear search query"
              className="absolute right-4 p-1 rounded-full text-[#92949C] hover:text-[#F3F0E9] transition-colors duration-200"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Media Filter Tabs */}
        <div className="flex items-center justify-between mt-3.5 px-0.5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMediaFilter('multi')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                mediaFilter === 'multi'
                  ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                  : 'text-[#92949C] hover:text-[#F3F0E9] bg-[#15171C] border-[#252830]'
              }`}
            >
              All Results
            </button>
            <button
              onClick={() => setMediaFilter('movie')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                mediaFilter === 'movie'
                  ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                  : 'text-[#92949C] hover:text-[#F3F0E9] bg-[#15171C] border-[#252830]'
              }`}
            >
              Movies
            </button>
            <button
              onClick={() => setMediaFilter('tv')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                mediaFilter === 'tv'
                  ? 'bg-[#D6A85F] text-[#101114] font-semibold border-[#D6A85F]'
                  : 'text-[#92949C] hover:text-[#F3F0E9] bg-[#15171C] border-[#252830]'
              }`}
            >
              TV Series
            </button>
          </div>

          {results.length > 0 && (
            <span className="text-xs text-[#92949C] font-mono">
              {results.length} found
            </span>
          )}
        </div>
      </div>

      {/* Suggested Trending Searches when query is empty */}
      {!query && (
        <div className="max-w-2xl mx-auto mb-16 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#92949C] uppercase tracking-wider mb-4">
            <TrendingUp className="w-4 h-4 text-[#D6A85F]" />
            Trending Searches on CineNOVA
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {trendingSearches.map((title) => (
              <button
                key={title}
                onClick={() => setQuery(title)}
                className="px-3.5 py-1.5 rounded-lg bg-[#15171C] hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/50 text-xs text-[#F3F0E9] transition-all duration-200"
              >
                {title}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results View */}
      {isLoading ? (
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
      ) : results.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
          {results.map((movie) => (
            <MovieCard
              key={`${movie.id || movie.tmdb_id}-${movie.title || movie.name}`}
              movie={movie}
              onSelect={onSelectMovie}
            />
          ))}
        </div>
      ) : hasSearched ? (
        <div className="text-center py-20 bg-[#15171C] rounded-2xl border border-[#252830] max-w-xl mx-auto p-8">
          <Film className="w-10 h-10 text-[#686B75] mx-auto mb-3" />
          <h3 className="text-base font-semibold text-[#F3F0E9]">No titles found for &quot;{query}&quot;</h3>
          <p className="text-xs text-[#92949C] mt-1.5">
            Check the spelling or try searching for a different keyword, director, or franchise.
          </p>
        </div>
      ) : null}
    </div>
  );
};
