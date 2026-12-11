import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type { Movie } from '../types';
import { MovieCard } from './MovieCard';

interface MovieRowProps {
  title: string;
  subtitle?: string;
  movies: Movie[];
  isLoading?: boolean;
  onSelectMovie: (movie: Movie) => void;
  isAiRow?: boolean;
  prioritizeImages?: boolean;
  rightAction?: React.ReactNode;
}

export const MovieRow: React.FC<MovieRowProps> = React.memo(({
  title,
  subtitle,
  movies,
  isLoading = false,
  onSelectMovie,
  isAiRow = false,
  prioritizeImages = false,
  rightAction
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = scrollContainerRef.current.clientWidth * 0.75;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  if (!isLoading && movies.length === 0) {
    return null;
  }

  const hasHeaderTitle = Boolean(title || subtitle || rightAction);
  const showDesktopArrows = movies.length > 0 || isLoading;

  return (
    <section className={`relative ${title ? 'py-6 sm:py-8 px-4 sm:px-8 max-w-7xl mx-auto w-full' : 'mt-4 w-full'}`}>
      {/* Row Header */}
      {(hasHeaderTitle || showDesktopArrows) && (
        <div className={`flex items-end justify-between gap-4 ${hasHeaderTitle ? 'mb-4' : 'mb-2.5'}`}>
          <div className="min-w-0">
            {title && (
              <div className="flex items-center gap-2.5">
                {isAiRow && (
                  <span className="p-1.5 rounded-md bg-[#202229] border border-[#252830] text-[#D6A85F] flex-none">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                )}
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F3F0E9] truncate">
                  {title}
                </h3>
              </div>
            )}
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#92949C] mt-1">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-none">
            {rightAction}
            {/* Scroll Arrows for Desktop */}
            {showDesktopArrows && (
              <div className="hidden sm:flex items-center gap-1.5 ml-1">
                <button
                  onClick={() => scroll('left')}
                  aria-label={`Scroll ${title || 'recommendations'} left`}
                  className="p-2 rounded-lg bg-[#191B20] hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/50 text-[#92949C] hover:text-[#F3F0E9] transition-colors duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => scroll('right')}
                  aria-label={`Scroll ${title || 'recommendations'} right`}
                  className="p-2 rounded-lg bg-[#191B20] hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/50 text-[#92949C] hover:text-[#F3F0E9] transition-colors duration-200 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cards Carousel */}
      <div
        ref={scrollContainerRef}
        tabIndex={0}
        aria-label={`${title || 'Movie'} carousel`}
        className="flex gap-3.5 sm:gap-4 overflow-x-auto hide-scrollbar scroll-smooth snap-x snap-mandatory pb-2 pt-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6A85F]/60 rounded-xl"
      >
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex-none w-[144px] sm:w-[172px] md:w-[192px] flex flex-col animate-pulse"
              >
                <div className="aspect-[2/3] w-full rounded-xl bg-[#191B20] border border-[#252830]" />
                <div className="mt-2.5 px-0.5 space-y-1.5 min-h-[38px]">
                  <div className="h-3.5 bg-[#191B20] rounded w-3/4" />
                  <div className="h-3 bg-[#191B20] rounded w-1/2" />
                </div>
              </div>
            ))
          : movies.map((movie, index) => (
              <div
                key={movie.id || movie.tmdb_id || movie.title}
                className="flex-none w-[144px] sm:w-[172px] md:w-[192px] snap-start"
              >
                <MovieCard
                  movie={movie}
                  onSelect={onSelectMovie}
                  showAiBadge={isAiRow}
                  priority={prioritizeImages && index < 5}
                />
              </div>
            ))}
      </div>
    </section>
  );
});

MovieRow.displayName = 'MovieRow';
