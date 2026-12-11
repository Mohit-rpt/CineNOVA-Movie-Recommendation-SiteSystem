import React, { useState, useEffect } from 'react';
import { Film, Search, Bookmark, Sparkles, SlidersHorizontal, Key } from 'lucide-react';
import { watchlistService } from '../services/watchlist';

interface NavbarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  onOpenSearch: () => void;
  onOpenTmdbModal: () => void;
  isTmdbConfigured: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onNavigate,
  onOpenSearch,
  onOpenTmdbModal,
  isTmdbConfigured,
}) => {
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateCount = () => {
      setWatchlistCount(watchlistService.getWatchlist().length);
    };
    updateCount();
    const unsubscribe = watchlistService.subscribe(updateCount);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'explore', label: 'Explore', icon: SlidersHorizontal },
    { id: 'ai-studio', label: 'AI Studio', icon: Sparkles, badge: 'AI' },
    { id: 'movies', label: 'Movies' },
    { id: 'series', label: 'Series' },
    { id: 'my-list', label: 'My List', count: watchlistCount },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-200 ${
        scrolled
          ? 'surface-nav shadow-lg shadow-black/40 py-3'
          : 'bg-gradient-to-b from-[#101114]/90 via-[#101114]/55 to-transparent py-4 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 lg:gap-4">
        {/* Brand Logo */}
        <div
          onClick={() => onNavigate('home')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate('home');
            }
          }}
          className="flex items-center gap-2.5 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] rounded-lg select-none flex-none"
        >
          <div className="w-9 h-9 rounded-lg bg-[#191B20] border border-[#252830] group-hover:border-[#D6A85F]/60 flex items-center justify-center transition-colors duration-200">
            <Film className="w-4.5 h-4.5 text-[#D6A85F] transition-transform duration-200 group-hover:scale-105" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg lg:text-xl font-bold tracking-tight text-[#F3F0E9] leading-none whitespace-nowrap">
              Cine<span className="text-[#D6A85F]">NOVA</span>
            </span>
            <span className="text-[9px] uppercase tracking-[0.2em] text-[#686B75] font-medium mt-1 hidden lg:block whitespace-nowrap">
              Cinema Curated
            </span>
          </div>
        </div>

        {/* Desktop & Tablet Navigation Links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1 lg:gap-1.5">
          {navLinks.map((link) => {
            const isActive = currentTab === link.id;
            const Icon = link.icon;
            return (
              <button
                key={link.id}
                onClick={() => onNavigate(link.id)}
                className={`relative px-2.5 lg:px-3.5 py-1.5 rounded-lg text-xs lg:text-sm font-medium whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] ${
                  isActive
                    ? 'text-[#D6A85F] bg-[#191B20] border border-[#252830]'
                    : 'text-[#92949C] hover:text-[#F3F0E9] hover:bg-[#191B20]/60 border border-transparent'
                }`}
              >
                {Icon && (
                  <Icon
                    className={`w-3.5 h-3.5 flex-none transition-colors duration-200 ${
                      isActive ? 'text-[#D6A85F]' : 'text-[#686B75]'
                    }`}
                  />
                )}
                <span>{link.label}</span>

                {link.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase ${
                      isActive
                        ? 'bg-[#D6A85F] text-[#101114]'
                        : 'bg-[#202229] text-[#D6A85F] border border-[#252830]'
                    }`}
                  >
                    {link.badge}
                  </span>
                )}

                {typeof link.count === 'number' && link.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      isActive
                        ? 'bg-[#D6A85F] text-[#101114]'
                        : 'bg-[#202229] text-[#F3F0E9] border border-[#252830]'
                    }`}
                  >
                    {link.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 flex-none">
          {/* Quick Search Trigger */}
          <button
            onClick={onOpenSearch}
            aria-label="Search movies"
            className="group flex items-center gap-2 px-2.5 lg:px-3 py-1.5 rounded-lg bg-[#15171C]/90 hover:bg-[#191B20] border border-[#252830] hover:border-[#353944] text-[#92949C] hover:text-[#F3F0E9] text-xs whitespace-nowrap transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
          >
            <Search className="w-3.5 h-3.5 text-[#92949C] group-hover:text-[#D6A85F] transition-colors duration-200" />
            <span className="hidden lg:inline text-xs">Search titles...</span>
            <kbd className="hidden xl:inline text-[10px] font-mono bg-[#101114] px-1.5 py-0.5 rounded text-[#686B75] border border-[#252830]">
              ⌘K
            </kbd>
          </button>

          {/* TMDB Connection Button */}
          <button
            onClick={onOpenTmdbModal}
            aria-label="TMDB Configuration"
            title={isTmdbConfigured ? 'TMDB API Connected' : 'Click to connect TMDB API Key'}
            className={`p-2 rounded-lg border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] ${
              isTmdbConfigured
                ? 'bg-[#191B20] border-[#252830] text-emerald-400 hover:bg-[#202229] hover:border-emerald-500/40'
                : 'bg-[#191B20] border-[#D6A85F]/40 text-[#D6A85F] hover:bg-[#202229] animate-pulse-subtle'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
          </button>

          {/* Mobile Watchlist Link button */}
          <button
            onClick={() => onNavigate('my-list')}
            aria-label="View My List"
            className="md:hidden relative p-2 rounded-lg bg-[#191B20] border border-[#252830] text-[#F3F0E9] hover:border-[#353944] transition-colors duration-200"
          >
            <Bookmark className="w-4 h-4 text-[#D6A85F]" />
            {watchlistCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D6A85F] text-[#101114] text-[9px] font-bold flex items-center justify-center">
                {watchlistCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
