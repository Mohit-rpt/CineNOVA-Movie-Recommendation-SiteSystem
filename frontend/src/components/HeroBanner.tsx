import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Plus, Check, Star, Info, ChevronRight, ChevronLeft, Sparkles, Film } from 'lucide-react';
import type { Movie } from '../types';
import { watchlistService } from '../services/watchlist';
import { getTmdbImageUrl } from '../utils/image';

interface HeroBannerProps {
  featuredMovies: Movie[];
  onSelectMovie: (movie: Movie) => void;
  onPlayTrailer: (movie: Movie) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  featuredMovies,
  onSelectMovie,
  onPlayTrailer,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const preloadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const imgRef = useRef<HTMLImageElement>(null);

  const currentMovie = (featuredMovies.length > 0 && featuredMovies[currentIndex])
    ? featuredMovies[currentIndex]
    : (featuredMovies[0] || null);

  useEffect(() => {
    if (!currentMovie) return;
    const movieId = currentMovie.id || currentMovie.tmdb_id || 0;
    setInWatchlist(watchlistService.isInWatchlist(movieId));
    const unsubscribe = watchlistService.subscribe(() => {
      setInWatchlist(watchlistService.isInWatchlist(movieId));
    });
    return unsubscribe;
  }, [currentMovie]);

  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [featuredMovies.length]);

  const preloadNextBackdrop = useCallback(() => {
    if (featuredMovies.length <= 1) return;
    const nextMovie = featuredMovies[(currentIndex + 1) % featuredMovies.length];
    if (!nextMovie) return;
    const nextUrl =
      getTmdbImageUrl(nextMovie.backdrop_path, 'w1280') ||
      getTmdbImageUrl(nextMovie.poster_path, 'w1280');
    if (nextUrl && !preloadedImagesRef.current.has(nextUrl)) {
      const preloadImg = new Image();
      preloadImg.decoding = 'async';
      preloadImg.src = nextUrl;
      preloadedImagesRef.current.set(nextUrl, preloadImg);
    }
  }, [featuredMovies, currentIndex]);

  const rawBackdrop = currentMovie
    ? (getTmdbImageUrl(currentMovie.backdrop_path, 'w1280') || getTmdbImageUrl(currentMovie.poster_path, 'w1280'))
    : null;
  const backdropUrl = rawBackdrop && errorUrl !== rawBackdrop ? rawBackdrop : null;

  // Mark current backdrop as seen and trigger next-slide preload if current is already cached
  useEffect(() => {
    if (!backdropUrl) return;
    if (!preloadedImagesRef.current.has(backdropUrl) && imgRef.current) {
      preloadedImagesRef.current.set(backdropUrl, imgRef.current);
    }
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      preloadNextBackdrop();
    }
  }, [backdropUrl, preloadNextBackdrop]);

  if (!currentMovie) {
    return (
      <div className="relative w-full h-[65vh] min-h-[480px] bg-[#101114] flex items-center justify-center border-b border-[#252830]">
        <div className="text-center p-8 max-w-md">
          <div className="w-12 h-12 rounded-xl bg-[#191B20] border border-[#252830] flex items-center justify-center mx-auto mb-4 text-[#D6A85F]">
            <Film className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-semibold text-[#F3F0E9] mb-2">CineNOVA Editorial Discovery</h2>
          <p className="text-xs text-[#92949C]">Discover Beyond the Screen. Curated cinema and AI taste matching.</p>
        </div>
      </div>
    );
  }

  const title = currentMovie.title || currentMovie.name || 'Featured Title';

  const releaseYear = (currentMovie.release_date || currentMovie.first_air_date || '').substring(0, 4);
  const rating = currentMovie.vote_average ? Number(currentMovie.vote_average).toFixed(1) : null;
  const isTv = currentMovie.media_type === 'tv' || Boolean(currentMovie.first_air_date);

  const handleWatchlist = () => {
    const added = watchlistService.toggleWatchlist(currentMovie);
    setInWatchlist(added);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + featuredMovies.length) % featuredMovies.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
  };

  return (
    <div className="relative w-full h-[78vh] min-h-[540px] max-h-[820px] overflow-hidden select-none bg-[#15171C] border-b border-[#252830]/60">
      {/* Background Backdrop Image with Clean Charcoal Fallback */}
      {backdropUrl ? (
        <div className="absolute inset-0 bg-[#15171C]">
          <img
            ref={imgRef}
            key={backdropUrl}
            src={backdropUrl}
            alt={`${title} backdrop`}
            fetchPriority="high"
            decoding="async"
            onLoad={preloadNextBackdrop}
            onError={() => setErrorUrl(backdropUrl)}
            className="w-full h-full object-cover object-center sm:object-[center_25%] animate-fadeIn"
          />
        </div>
      ) : (
        <div className="absolute inset-0 bg-[#15171C]" />
      )}

      {/* Subtle Directional Scrims ONLY for Navbar & Readable Typography */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-[#101114]/75 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/55 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101114]/95 via-[#101114]/55 to-transparent max-w-3xl" />

      {/* Hero Content */}
      <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-8 pt-24 pb-20 sm:pb-24 flex flex-col justify-end z-10">
        <div className="max-w-2xl">
          {/* Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-3.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wider uppercase bg-[#15171C]/90 border border-[#D6A85F]/40 text-[#D6A85F]">
              <Sparkles className="w-3 h-3" />
              Featured Spotlight
            </span>

            <span className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#15171C]/80 text-[#F3F0E9] border border-[#252830] uppercase tracking-wide">
              {isTv ? 'Series' : 'Film'}
            </span>

            {rating && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#15171C]/85 text-[#F3F0E9] border border-[#252830]">
                <Star className="w-3 h-3 fill-[#D6A85F] text-[#D6A85F]" />
                {rating}
              </span>
            )}

            {releaseYear && (
              <span className="text-[11px] text-[#92949C] font-medium px-2.5 py-1 rounded-md bg-[#15171C]/80 border border-[#252830]">
                {releaseYear}
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-[#F3F0E9] tracking-tight leading-[1.08] mb-3.5">
            {title}
          </h1>

          {/* Overview */}
          <p className="text-sm sm:text-base text-[#F3F0E9]/85 line-clamp-3 leading-relaxed mb-6 max-w-xl">
            {currentMovie.overview || 'Explore this acclaimed title on CineNOVA.'}
          </p>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Primary Button: Champagne Gold */}
            <button
              onClick={() => onPlayTrailer(currentMovie)}
              className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] font-semibold text-xs sm:text-sm whitespace-nowrap transition-all duration-200 shadow-lg shadow-black/40 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7BD7C]"
            >
              <Play className="w-4 h-4 fill-[#101114]" />
              Watch Trailer
            </button>

            {/* Secondary Button: Translucent Charcoal */}
            <button
              onClick={() => onSelectMovie(currentMovie)}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-[#15171C]/85 hover:bg-[#202229] text-[#F3F0E9] border border-[#252830] hover:border-[#353944] text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 backdrop-blur-sm active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
            >
              <Info className="w-4 h-4 text-[#D6A85F]" />
              Explore Details
            </button>

            {/* Add to Watchlist */}
            <button
              onClick={handleWatchlist}
              aria-label={inWatchlist ? 'Remove from My List' : 'Add to My List'}
              aria-pressed={inWatchlist}
              title={inWatchlist ? 'Saved in My List' : 'Add to My List'}
              className={`p-2.5 sm:p-3 rounded-lg border transition-all duration-200 backdrop-blur-sm active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] ${
                inWatchlist
                  ? 'bg-[#D6A85F]/15 border-[#D6A85F] text-[#D6A85F]'
                  : 'bg-[#15171C]/80 border-[#252830] text-[#F3F0E9] hover:bg-[#202229] hover:border-[#353944]'
              }`}
            >
              {inWatchlist ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Rotation Pagination Indicators & Nav Arrows */}
      <div className="absolute bottom-5 right-4 sm:bottom-8 sm:right-8 z-20 flex items-center gap-3">
        {featuredMovies.length > 1 && (
          <>
            <div className="flex items-center gap-1.5 mr-1">
              {featuredMovies.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    idx === currentIndex
                      ? 'w-6 bg-[#D6A85F]'
                      : 'w-2 bg-[#F3F0E9]/25 hover:bg-[#F3F0E9]/50'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handlePrev}
              aria-label="Previous featured movie"
              className="p-2 rounded-full bg-[#15171C]/80 hover:bg-[#202229] text-[#F3F0E9] border border-[#252830] hover:border-[#D6A85F]/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next featured movie"
              className="p-2 rounded-full bg-[#15171C]/80 hover:bg-[#202229] text-[#F3F0E9] border border-[#252830] hover:border-[#D6A85F]/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
