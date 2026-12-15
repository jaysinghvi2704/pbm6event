import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  mode: 'public' | 'admin';
  onSwitchMode: (mode: 'public' | 'admin') => void;
  onOpenReceiptLookup: () => void;
}

export function Navbar({ mode, onSwitchMode, onOpenReceiptLookup }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="carnival-ribbon h-1 w-full" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onSwitchMode('public');
          }}
          className="font-display text-base sm:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-rose-600 transition-colors cursor-pointer min-h-[40px] flex items-center"
        >
          Pushp Baal Mela 6.0
        </button>

        {mode === 'public' ? (
          <>
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <a
                href="#eligibility"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-2"
              >
                Eligibility
              </a>
              <a
                href="#categories"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-2"
              >
                Categories
              </a>
              <a
                href="#events"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-2"
              >
                Events
              </a>
              <button
                type="button"
                onClick={onOpenReceiptLookup}
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
              >
                Find Receipt
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 -mr-2 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </>
        ) : (
          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            <nav
              aria-label="Admin navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <span className="text-slate-900 font-semibold whitespace-nowrap shrink-0">
                Organising Committee Console
              </span>
            </nav>
            <button
              type="button"
              onClick={() => onSwitchMode('public')}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Public Website</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile navigation drawer */}
      {mode === 'public' && mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-2.5 flex flex-col divide-y divide-slate-100"
        >
          <a
            href="#eligibility"
            onClick={() => setMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            Eligibility
          </a>
          <a
            href="#categories"
            onClick={() => setMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            Categories
          </a>
          <a
            href="#events"
            onClick={() => setMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center text-sm font-medium text-slate-700 hover:text-slate-900"
          >
            Events
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenReceiptLookup();
            }}
            className="min-h-[44px] flex items-center text-left text-sm font-semibold text-rose-700 hover:text-rose-800 cursor-pointer"
          >
            Find Receipt
          </button>
        </nav>
      )}
    </header>
  );
}
