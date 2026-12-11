import React, { useEffect } from 'react';
import { X, ExternalLink, Play, Loader2 } from 'lucide-react';
import type { VideoItem } from '../types';

interface TrailerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  videos?: VideoItem[];
  isLoading?: boolean;
}

export const TrailerModal: React.FC<TrailerModalProps> = ({
  isOpen,
  onClose,
  title,
  videos = [],
  isLoading = false
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trailer = videos.find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser') && v.official
  ) || videos.find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  ) || videos.find((v) => v.site === 'YouTube');

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    title + ' official trailer'
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Trailer`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl surface-modal rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#252830] bg-[#191B20]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Play className="w-4 h-4 text-[#D6A85F] fill-[#D6A85F] flex-none" />
            <h3 className="text-base sm:text-lg font-semibold text-[#F3F0E9] truncate">
              {title}
            </h3>
            {!isLoading && trailer && (
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[10px] font-medium bg-[#202229] border border-[#252830] text-[#D6A85F] flex-none">
                {trailer.type || 'Trailer'}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close trailer modal"
            className="p-1.5 rounded-lg bg-[#202229] hover:bg-[#282B34] text-[#92949C] hover:text-[#F3F0E9] border border-[#252830] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] flex-none"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Frame */}
        <div className="aspect-video w-full bg-[#101114] flex items-center justify-center">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 text-center p-8">
              <Loader2 className="w-8 h-8 text-[#D6A85F] animate-spin" />
              <p className="text-xs sm:text-sm text-[#92949C]">Loading official trailer...</p>
            </div>
          ) : trailer ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailer.key}?autoplay=1&rel=0`}
              title={`${title} Trailer`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="p-8 text-center flex flex-col items-center max-w-md">
              <div className="w-14 h-14 rounded-xl bg-[#191B20] border border-[#252830] flex items-center justify-center mb-4 text-[#D6A85F]">
                <Play className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-semibold text-[#F3F0E9]">Official Trailer Stream</h4>
              <p className="text-xs sm:text-sm text-[#92949C] mt-2 leading-relaxed">
                Direct trailer playback is unavailable for this title. You can view the official trailer on YouTube.
              </p>
              <a
                href={youtubeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] text-[#101114] font-semibold text-sm transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7BD7C]"
              >
                Watch on YouTube <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
