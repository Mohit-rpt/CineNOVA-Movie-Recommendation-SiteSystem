import React, { useState, useEffect, useRef } from 'react';
import { Film, ImageOff } from 'lucide-react';
import { getTmdbImageUrl } from '../utils/image';

interface PosterImageProps {
  path?: string | null;
  title: string;
  className?: string;
  size?: 'w300' | 'w342' | 'w500' | 'original';
  priority?: boolean;
}

export const PosterImage: React.FC<PosterImageProps> = React.memo(({
  path,
  title,
  className = '',
  size = 'w342',
  priority = false,
}) => {
  const imageUrl = getTmdbImageUrl(path, size);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [errorUrl, setErrorUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const hasError = Boolean(imageUrl && errorUrl === imageUrl);
  const isLoaded = Boolean(imageUrl && loadedUrl === imageUrl);

  // Handle cached images where browser marks complete synchronously before onLoad listener fires
  useEffect(() => {
    const img = imgRef.current;
    if (imageUrl && img && img.complete) {
      if (img.naturalWidth > 0) {
        setLoadedUrl(imageUrl);
      } else {
        setErrorUrl(imageUrl);
      }
    }
  }, [imageUrl]);

  if (!imageUrl || hasError) {
    return (
      <div
        className={`w-full h-full aspect-[2/3] bg-[#191B20] border border-[#252830] flex flex-col items-center justify-center p-4 text-center select-none ${className}`}
      >
        <div className="w-11 h-11 rounded-lg bg-[#202229] border border-[#252830] flex items-center justify-center mb-3">
          {hasError ? (
            <ImageOff className="w-5 h-5 text-[#92949C]" />
          ) : (
            <Film className="w-5 h-5 text-[#D6A85F]" />
          )}
        </div>
        <p className="text-xs font-medium text-[#F3F0E9] line-clamp-3 leading-snug">{title}</p>
        <span className="text-[10px] text-[#686B75] mt-1.5 uppercase tracking-widest font-medium">
          {hasError ? 'Poster Unavailable' : 'CineNOVA'}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full aspect-[2/3] overflow-hidden bg-[#15171C] ${className}`}>
      {!isLoaded && (
        <div className="absolute inset-0 bg-[#191B20] animate-pulse" />
      )}
      <img
        ref={imgRef}
        src={imageUrl}
        alt={`${title} poster`}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        width={342}
        height={513}
        onLoad={() => setLoadedUrl(imageUrl)}
        onError={() => setErrorUrl(imageUrl)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
});

PosterImage.displayName = 'PosterImage';
