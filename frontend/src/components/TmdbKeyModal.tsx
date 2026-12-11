import React, { useState, useEffect, useRef } from 'react';
import { X, Key, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface TmdbKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConfigured: boolean;
  onKeyUpdated: () => void;
}

export const TmdbKeyModal: React.FC<TmdbKeyModalProps> = ({
  isOpen,
  onClose,
  isConfigured,
  onKeyUpdated
}) => {
  const [apiKey, setApiKey] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;

    setIsSubmitting(true);
    setMessage(null);
    setError(null);

    try {
      const res = await api.updateTmdbKey(apiKey.trim());
      setMessage(res.message || 'TMDB API Key configured successfully!');
      setApiKey('');
      onKeyUpdated();
      setTimeout(() => {
        onClose();
        setMessage(null);
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to update API key');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TMDB API Configuration"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md surface-modal rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#92949C] hover:text-[#F3F0E9] hover:bg-[#202229] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#191B20] border border-[#252830] flex items-center justify-center text-[#D6A85F]">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-[#F3F0E9]">TMDB API Connection</h3>
            <p className="text-xs text-[#92949C]">Connect your TMDB key for live metadata and imagery</p>
          </div>
        </div>

        <div className="mb-5 p-3.5 rounded-xl bg-[#191B20] border border-[#252830] flex items-center justify-between">
          <span className="text-xs text-[#92949C] font-medium">Current Status</span>
          {isConfigured ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> TMDB Connected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#D6A85F]/10 border border-[#D6A85F]/30 text-[#D6A85F]">
              <AlertCircle className="w-3.5 h-3.5" /> Offline Catalog Mode
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="tmdb-key-input" className="block text-xs font-medium text-[#F3F0E9] mb-1.5">
              Enter TMDB API Key (v3)
            </label>
            <input
              id="tmdb-key-input"
              ref={inputRef}
              type="password"
              placeholder="e.g. 1a2b3c4d5e6f7g8h9i0j..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#191B20] border border-[#252830] text-[#F3F0E9] placeholder-[#686B75] text-sm focus:outline-none focus:border-[#D6A85F] focus:ring-1 focus:ring-[#D6A85F] transition-colors duration-200"
              required
            />
            <p className="text-[11px] text-[#92949C] mt-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D6A85F]" /> Key is proxied securely by the CineNOVA backend
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 text-xs text-red-300">
              {error}
            </div>
          )}

          {message && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
              {message}
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg bg-[#191B20] hover:bg-[#202229] border border-[#252830] text-[#F3F0E9] text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !apiKey.trim()}
              className="flex-1 py-2.5 rounded-lg bg-[#D6A85F] hover:bg-[#E7BD7C] disabled:opacity-45 text-[#101114] text-sm font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7BD7C]"
            >
              {isSubmitting ? 'Saving...' : 'Save & Connect'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
