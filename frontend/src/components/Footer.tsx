import React from 'react';
import { Film, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-[#252830] bg-[#15171C] py-10 sm:py-12 px-4 sm:px-8 text-[#92949C] text-xs pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        {/* Brand */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-7 h-7 rounded-lg bg-[#191B20] border border-[#252830] flex items-center justify-center">
              <Film className="w-4 h-4 text-[#D6A85F]" />
            </div>
            <span className="text-base font-bold text-[#F3F0E9] tracking-tight">
              Cine<span className="text-[#D6A85F]">NOVA</span>
            </span>
          </div>
          <p className="text-[#92949C] max-w-sm text-xs leading-relaxed">
            Discover Beyond the Screen. Personalized film recommendations powered by CineNOVA&apos;s pretrained content-similarity engine.
          </p>
        </div>

        {/* TMDB Attribution & AI Model Notes */}
        <div className="flex flex-col items-center md:items-end text-center md:text-right max-w-md">
          <div className="inline-flex items-center gap-1.5 text-[#D6A85F] font-medium mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Pretrained Model Architecture (45,447 Films)</span>
          </div>
          <p className="text-[#686B75] text-[11px] leading-relaxed">
            This product uses the TMDB API for cinematic metadata and artwork, and is not endorsed or certified by TMDB.
          </p>
          <p className="mt-3 text-[#686B75] text-[11px]">
            CineNOVA Editorial Discovery Platform
          </p>
        </div>
      </div>
    </footer>
  );
};
