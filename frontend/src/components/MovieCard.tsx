import React, { useState, useEffect, useRef } from 'react';
import { Star, Plus, Check, Sparkles } from 'lucide-react';
import type { Movie } from '../types';
import { PosterImage } from './PosterImage';
import { watchlistService } from '../services/watchlist';

interface MovieCardProps {
  movie: Movie;
  onSelect: (movie: Movie) => void;
  showAiBadge?: boolean;
  showExpandedReason?: boolean;
  priority?: boolean;
}

export const MovieCard: React.FC<MovieCardProps> = React.memo(({
  movie,
  onSelect,
  showAiBadge = false,
  showExpandedReason = false,
  priority = false,
}) => {
  const movieId = movie.id || movie.tmdb_id || 0;
  const [inWatchlist, setInWatchlist] = useState(() => watchlistService.isInWatchlist(movieId));
  const [feedbackLabel, setFeedbackLabel] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setInWatchlist(watchlistService.isInWatchlist(movieId));
    const unsubscribe = watchlistService.subscribe(() => {
      setInWatchlist(watchlistService.isInWatchlist(movieId));
    });
    return () => {
      unsubscribe();
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, [movieId]);

  const handleWatchlistClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const added = watchlistService.toggleWatchlist(movie);
    setInWatchlist(added);
    setFeedbackLabel(added ? 'Saved' : 'Removed');
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackLabel(null);
    }, 1300);
  };

  const title = movie.title || movie.name || 'Untitled';
  const releaseYear = (movie.release_date || movie.first_air_date || '').substring(0, 4);
  const rating = movie.vote_average ? Number(movie.vote_average).toFixed(1) : null;
  const isTv = movie.media_type === 'tv' || Boolean(movie.first_air_date);

  const genreSubtitle = typeof movie.genres === 'string'
    ? movie.genres
    : Array.isArray(movie.genres) && movie.genres.length > 0
    ? movie.genres.map((g) => (typeof g === 'string' ? g : g.name)).slice(0, 2).join(' · ')
    : isTv
    ? 'Series'
    : 'Feature Film';

  return (
    <div
      onClick={() => onSelect(movie)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(movie);
        }
      }}
      className="group relative flex flex-col text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] rounded-xl transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Poster Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[#191B20] border border-[#252830] shadow-md shadow-black/40 group-hover:border-[#3A3E4A] group-hover:shadow-xl group-hover:shadow-black/60 transition-all duration-200">
        <div className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.04]">
          <PosterImage path={movie.poster_path} title={title} priority={priority} />
        </div>

        {/* Subtle Dark Overlay at bottom for text legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101114]/90 via-[#101114]/15 to-transparent opacity-80 group-hover:opacity-95 transition-opacity duration-200" />

        {/* AI Match Badge (Top Left - only when relevant) */}
        {(showAiBadge || movie.is_ai_pick) && (
          <div className="absolute top-2.5 left-2.5 z-10">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide bg-[#101114]/85 backdrop-blur-sm text-[#D6A85F] border border-[#D6A85F]/40">
              <Sparkles className="w-2.5 h-2.5" />
              {movie.match_percentage ? `${movie.match_percentage}% MATCH` : 'AI PICK'}
            </span>
          </div>
        )}

        {/* Watchlist Toggle Button (Top Right) */}
        <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
          {feedbackLabel && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#101114]/90 text-[#D6A85F] border border-[#D6A85F]/40 animate-fadeIn">
              {feedbackLabel}
            </span>
          )}
          <button
            onClick={handleWatchlistClick}
            aria-label={inWatchlist ? `Remove ${title} from My List` : `Add ${title} to My List`}
            aria-pressed={inWatchlist}
            title={inWatchlist ? 'In My List' : 'Add to My List'}
            className={`p-2 rounded-lg backdrop-blur-sm transition-all duration-200 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] ${
              inWatchlist
                ? 'bg-[#D6A85F] text-[#101114] border border-[#D6A85F] opacity-100 shadow-sm'
                : 'bg-[#101114]/80 text-[#F3F0E9] border border-[#252830] hover:bg-[#202229] hover:border-[#D6A85F]/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
            }`}
          >
            {inWatchlist ? <Check className="w-3.5 h-3.5 stroke-[2.75]" /> : <Plus className="w-3.5 h-3.5 stroke-[2.25]" />}
          </button>
        </div>

        {/* Rating & Release Year Footer Over Poster Scrim */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
          {rating && Number(rating) > 0 ? (
            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#101114]/80 backdrop-blur-sm border border-[#252830]">
              <Star className="w-3 h-3 text-[#D6A85F] fill-[#D6A85F]" />
              <span className="text-[11px] font-semibold text-[#F3F0E9]">{rating}</span>
            </div>
          ) : (
            <span />
          )}

          {releaseYear && (
            <span className="text-[11px] font-medium text-[#F3F0E9]/85 px-1.5 py-0.5 rounded bg-[#101114]/75 backdrop-blur-sm border border-[#252830]">
              {releaseYear}
            </span>
          )}
        </div>
      </div>

      {/* Card Info Below Poster */}
      <div className="mt-2.5 px-0.5 flex flex-col min-h-[38px]">
        <h4 className="text-sm font-semibold text-[#F3F0E9] group-hover:text-[#D6A85F] line-clamp-1 transition-colors duration-200 leading-snug">
          {title}
        </h4>

        {showExpandedReason && movie.ai_explanation ? (
          <>
            <p className="text-[11px] text-[#92949C] line-clamp-1 mt-0.5">
              {genreSubtitle}
            </p>
            <div className="mt-1.5 pt-1.5 border-t border-[#252830] min-h-[34px]">
              <p
                title={movie.ai_explanation}
                className="text-[11px] text-[#D6A85F]/90 line-clamp-2 leading-snug font-medium"
              >
                {movie.ai_explanation}
              </p>
            </div>
          </>
        ) : movie.ai_explanation ? (
          <p
            title={movie.ai_explanation}
            className="text-[11px] text-[#D6A85F]/90 line-clamp-1 mt-0.5 font-medium"
          >
            {movie.ai_explanation}
          </p>
        ) : (
          <p className="text-[11px] text-[#92949C] line-clamp-1 mt-0.5">
            {genreSubtitle}
          </p>
        )}
      </div>
    </div>
  );
});

MovieCard.displayName = 'MovieCard';
