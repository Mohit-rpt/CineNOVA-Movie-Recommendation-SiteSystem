import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Star, Clock, Calendar, Play, Plus, Check, Tv, Film, User, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Movie, MovieDetail } from '../types';
import { api } from '../services/api';
import { watchlistService } from '../services/watchlist';
import { PosterImage } from '../components/PosterImage';
import { MovieRow } from '../components/MovieRow';
import { getTmdbImageUrl } from '../utils/image';

interface DetailPageProps {
  movie: Movie;
  onBack: () => void;
  onSelectMovie: (movie: Movie) => void;
  onPlayTrailer: (movie: Movie) => void;
}

export const DetailPage: React.FC<DetailPageProps> = ({
  movie,
  onBack,
  onSelectMovie,
  onPlayTrailer
}) => {
  const [detail, setDetail] = useState<MovieDetail | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [aiRecs, setAiRecs] = useState<Movie[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [failedProfilePaths, setFailedProfilePaths] = useState<Record<string, boolean>>({});

  // Cast carousel scroll state
  const castScrollRef = useRef<HTMLDivElement>(null);
  const castScrollLockRef = useRef<number>(0);
  const [canScrollCastLeft, setCanScrollCastLeft] = useState(false);
  const [canScrollCastRight, setCanScrollCastRight] = useState(false);

  const movieId = movie.id || movie.tmdb_id || 0;
  const isTv = movie.media_type === 'tv' || Boolean(movie.first_air_date);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setInWatchlist(watchlistService.isInWatchlist(movieId));
    const unsubscribe = watchlistService.subscribe(() => {
      setInWatchlist(watchlistService.isInWatchlist(movieId));
    });

    let isMounted = true;
    async function fetchDetails() {
      try {
        let data: MovieDetail | null = null;
        if (isTv) {
          data = await api.getTVDetail(movieId);
        } else {
          data = await api.getMovieDetail(movieId);
        }
        if (isMounted) {
          setDetail(data || (movie as MovieDetail));
        }
      } catch (err) {
        console.error('Failed to fetch details', err);
        if (isMounted) setDetail(movie as MovieDetail);
      }
    }

    fetchDetails();
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [movieId, isTv]);

  useEffect(() => {
    let isMounted = true;
    async function fetchAiRecs() {
      const titleToQuery = movie.title || movie.name || '';
      if (!titleToQuery) return;
      setAiLoading(true);
      try {
        const recs = await api.recommendByMovie(titleToQuery, 10);
        if (isMounted) setAiRecs(recs);
      } catch (e) {
        console.error(e);
      } finally {
        if (isMounted) setAiLoading(false);
      }
    }
    fetchAiRecs();
    return () => { isMounted = false; };
  }, [movie]);

  const [backdropError, setBackdropError] = useState(false);

  useEffect(() => {
    setBackdropError(false);
  }, [movie]);

  const handleWatchlist = () => {
    const added = watchlistService.toggleWatchlist(detail || movie);
    setInWatchlist(added);
  };

  const title = detail?.title || detail?.name || movie.title || movie.name || 'Untitled';
  const backdropUrl = !backdropError
    ? getTmdbImageUrl(detail?.backdrop_path || movie.backdrop_path, 'original')
    : null;

  const releaseDate = detail?.release_date || detail?.first_air_date || movie.release_date || movie.first_air_date || '';
  const releaseYear = releaseDate.substring(0, 4);
  const rating = (detail?.vote_average || movie.vote_average) ? Number(detail?.vote_average || movie.vote_average).toFixed(1) : null;
  const runtime = detail?.runtime ? `${Math.floor(detail.runtime / 60)}h ${detail.runtime % 60}m` : null;

  const cast = detail?.credits?.cast?.slice(0, 16) || [];
  const director = detail?.credits?.crew?.find((c) => c.job === 'Director')?.name;

  const updateCastScrollButtons = useCallback(() => {
    const el = castScrollRef.current;
    if (!el) {
      setCanScrollCastLeft(false);
      setCanScrollCastRight(false);
      return;
    }
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollCastLeft(el.scrollLeft > 2);
    setCanScrollCastRight(maxScrollLeft > 2 && el.scrollLeft < maxScrollLeft - 2);
  }, []);

  useEffect(() => {
    const el = castScrollRef.current;
    if (!el) return;
    el.scrollLeft = 0;
    updateCastScrollButtons();

    const handleResize = () => updateCastScrollButtons();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateCastScrollButtons());
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [cast.length, movieId, updateCastScrollButtons]);

  const scrollCast = (direction: 'left' | 'right') => {
    const el = castScrollRef.current;
    if (!el) return;

    const now = Date.now();
    if (now - castScrollLockRef.current < 240) return;
    castScrollLockRef.current = now;

    const maxScrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
    const step = Math.max(240, Math.round(el.clientWidth * 0.75));
    const target =
      direction === 'left'
        ? Math.max(0, el.scrollLeft - step)
        : Math.min(maxScrollLeft, el.scrollLeft + step);

    el.scrollTo({ left: target, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#101114] pb-24">
      {/* Aligned Floating Back Navigation */}
      <div className="fixed top-20 left-0 right-0 z-30 pointer-events-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <button
            onClick={onBack}
            aria-label="Back to previous screen"
            className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#15171C]/90 hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/60 text-[#F3F0E9] text-xs font-medium backdrop-blur-sm transition-all duration-200 shadow-lg shadow-black/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
          >
            <ArrowLeft className="w-4 h-4 text-[#D6A85F]" />
            <span>Back</span>
          </button>
        </div>
      </div>

      {/* Backdrop Banner */}
      <div className="relative w-full h-[54vh] min-h-[380px] max-h-[580px] overflow-hidden bg-[#15171C]">
        {backdropUrl ? (
          <img
            src={backdropUrl}
            alt={`${title} backdrop`}
            onError={() => setBackdropError(true)}
            className="w-full h-full object-cover object-[center_22%] brightness-90 animate-fadeIn"
          />
        ) : (
          <div className="w-full h-full bg-[#15171C]" />
        )}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-[#101114]/75 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/75 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101114]/90 via-[#101114]/50 to-transparent max-w-3xl" />
      </div>

      {/* Main Content Info Container */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-8 -mt-32 sm:-mt-44 z-10">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-10 items-start">
          {/* Poster Card */}
          <div className="w-44 sm:w-56 md:w-68 lg:w-72 flex-none rounded-xl overflow-hidden shadow-2xl shadow-black/75 border border-[#252830] bg-[#191B20]">
            <PosterImage path={detail?.poster_path || movie.poster_path} title={title} size="w500" />
          </div>

          {/* Details Column */}
          <div className="w-full md:flex-1 pt-2 md:pt-14 min-w-0">
            {/* Tagline */}
            {detail?.tagline && (
              <p className="text-[#D6A85F] text-xs sm:text-sm tracking-[0.12em] uppercase font-medium mb-2">
                {detail.tagline}
              </p>
            )}

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#F3F0E9] tracking-tight leading-[1.1] mb-4">
              {title}
            </h1>

            {/* Meta Row */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs sm:text-sm text-[#92949C] mb-5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium bg-[#191B20] border border-[#252830] text-[#F3F0E9] uppercase text-xs">
                {isTv ? <Tv className="w-3.5 h-3.5 text-[#D6A85F]" /> : <Film className="w-3.5 h-3.5 text-[#D6A85F]" />}
                {isTv ? 'Series' : 'Film'}
              </span>

              {rating && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-[#191B20] text-[#F3F0E9] border border-[#252830]">
                  <Star className="w-3.5 h-3.5 fill-[#D6A85F] text-[#D6A85F]" />
                  {rating} / 10
                </span>
              )}

              {releaseYear && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#15171C] border border-[#252830] text-[#92949C]">
                  <Calendar className="w-3.5 h-3.5 text-[#686B75]" />
                  {releaseDate}
                </span>
              )}

              {runtime && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#15171C] border border-[#252830] text-[#92949C]">
                  <Clock className="w-3.5 h-3.5 text-[#686B75]" />
                  {runtime}
                </span>
              )}

              {director && (
                <span className="text-[#92949C] px-1">
                  Directed by <strong className="text-[#F3F0E9] font-medium">{director}</strong>
                </span>
              )}
            </div>

            {/* Genres */}
            <div className="flex flex-wrap gap-2 mb-6">
              {Array.isArray(detail?.genres)
                ? detail.genres.map((g: any, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-md text-xs font-medium bg-[#191B20] text-[#F3F0E9] border border-[#252830]"
                    >
                      {typeof g === 'string' ? g : g.name}
                    </span>
                  ))
                : typeof movie.genres === 'string'
                ? movie.genres.split(' ').filter(Boolean).map((g, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-md text-xs font-medium bg-[#191B20] text-[#F3F0E9] border border-[#252830]"
                    >
                      {g}
                    </span>
                  ))
                : null}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <button
                onClick={() => onPlayTrailer(detail || movie)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] font-semibold text-sm transition-all duration-200 shadow-lg shadow-black/40 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7BD7C]"
              >
                <Play className="w-4 h-4 fill-[#101114]" />
                Watch Trailer
              </button>

              <button
                onClick={handleWatchlist}
                aria-pressed={inWatchlist}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-lg border text-sm font-medium transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] ${
                  inWatchlist
                    ? 'bg-[#D6A85F]/15 border-[#D6A85F] text-[#D6A85F]'
                    : 'bg-[#191B20] border-[#252830] text-[#F3F0E9] hover:bg-[#202229] hover:border-[#353944]'
                }`}
              >
                {inWatchlist ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {inWatchlist ? 'In My List' : 'Add to My List'}
              </button>
            </div>

            {/* Overview */}
            <div className="mb-8 max-w-3xl">
              <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#92949C] mb-2">Synopsis</h3>
              <p className="text-sm sm:text-base text-[#F3F0E9]/90 leading-relaxed">
                {detail?.overview || movie.overview || 'No synopsis available for this title.'}
              </p>
            </div>

            {/* Top Cast */}
            {cast.length > 0 && (
              <div className="mb-6 w-full min-w-0">
                <div className="flex items-center justify-between gap-4 mb-3.5">
                  <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#92949C]">
                    Top Billed Cast
                  </h3>

                  {(canScrollCastLeft || canScrollCastRight) && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollCast('left')}
                        disabled={!canScrollCastLeft}
                        aria-label="Scroll cast left"
                        className="p-1.5 rounded-lg bg-[#191B20] hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/50 text-[#F3F0E9] disabled:opacity-35 disabled:hover:bg-[#191B20] disabled:hover:border-[#252830] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCast('right')}
                        disabled={!canScrollCastRight}
                        aria-label="Scroll cast right"
                        className="p-1.5 rounded-lg bg-[#191B20] hover:bg-[#202229] border border-[#252830] hover:border-[#D6A85F]/50 text-[#F3F0E9] disabled:opacity-35 disabled:hover:bg-[#191B20] disabled:hover:border-[#252830] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div
                  ref={castScrollRef}
                  onScroll={updateCastScrollButtons}
                  tabIndex={0}
                  aria-label="Top Billed Cast carousel"
                  className="flex flex-nowrap gap-3 w-full overflow-x-auto overflow-y-hidden scroll-smooth hide-scrollbar pb-2 touch-pan-x focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6A85F]/60 rounded-xl"
                >
                  {cast.map((actor, idx) => {
                    const hasProfile = Boolean(actor.profile_path && !failedProfilePaths[actor.profile_path]);
                    return (
                      <div
                        key={`${actor.id}-${idx}`}
                        className="flex-shrink-0 w-28 sm:w-32 p-3 rounded-xl bg-[#15171C] border border-[#252830] hover:border-[#353944] transition-colors duration-200 text-center"
                      >
                        <div className="w-16 h-16 flex-shrink-0 mx-auto rounded-full overflow-hidden bg-[#191B20] border border-[#252830] mb-2.5">
                          {hasProfile ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                              alt={actor.name}
                              loading="lazy"
                              decoding="async"
                              onError={() => {
                                if (actor.profile_path) {
                                  setFailedProfilePaths((prev) => ({ ...prev, [actor.profile_path!]: true }));
                                }
                              }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#686B75]">
                              <User className="w-7 h-7" />
                            </div>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#F3F0E9] line-clamp-1">{actor.name}</p>
                        <p className="text-[11px] text-[#92949C] line-clamp-1 mt-0.5 min-h-[16px]">
                          {actor.character || ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* AI Recommendations Section */}
        {aiRecs.length > 0 && (
          <div className="mt-10 pt-4 border-t border-[#252830]">
            <MovieRow
              title="CineNOVA AI Recommends"
              subtitle={`Pretrained TF-IDF cosine-similarity matches for ${title}`}
              movies={aiRecs}
              isLoading={aiLoading}
              onSelectMovie={onSelectMovie}
              isAiRow={true}
            />
          </div>
        )}

        {/* TMDB Similar Movies */}
        {detail?.similar?.results && detail.similar.results.length > 0 && (
          <div className="border-t border-[#252830]/70">
            <MovieRow
              title="More Like This"
              subtitle="Titles with similar audience appeal across the catalog"
              movies={detail.similar.results}
              onSelectMovie={onSelectMovie}
            />
          </div>
        )}
      </div>
    </div>
  );
};
