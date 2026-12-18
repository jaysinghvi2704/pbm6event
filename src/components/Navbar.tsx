import { useState } from 'react';
import { Menu, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface NavbarProps {
  mode: 'public' | 'admin';
  onSwitchMode: (mode: 'public' | 'admin') => void;
  onOpenReceiptLookup: () => void;
}

export function Navbar({ mode, onSwitchMode, onOpenReceiptLookup }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const languageSwitcher = (
    <div
      role="group"
      aria-label="Language selector"
      className="inline-flex items-center rounded-xl border border-amber-200 bg-amber-50/80 p-0.5 shrink-0"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2 sm:px-2.5 min-h-[32px] sm:min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'en'
            ? 'bg-rose-600 text-white shadow-xs'
            : 'text-slate-700 hover:text-slate-900'
        }`}
      >
        {t.langEnglish}
      </button>
      <span aria-hidden="true" className="text-amber-300 text-xs px-0.5 select-none">
        |
      </span>
      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={`px-2 sm:px-2.5 min-h-[32px] sm:min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          lang === 'hi'
            ? 'bg-rose-600 text-white shadow-xs'
            : 'text-slate-700 hover:text-slate-900'
        }`}
      >
        {t.langHindi}
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF7]/95 backdrop-blur-md border-b border-amber-200/80 shadow-xs">
      <div className="carnival-ribbon h-1.5 w-full" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onSwitchMode('public');
          }}
          className="inline-flex items-center gap-2 font-display text-sm sm:text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-rose-600 transition-colors cursor-pointer min-h-[40px]"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-rose-500 via-amber-400 to-teal-500 text-white inline-flex items-center justify-center shadow-xs shrink-0"
          >
            <Sparkles className="w-4 h-4" />
          </span>
          <span>{t.brandName}</span>
        </button>

        {mode === 'public' ? (
          <div className="flex items-center gap-2 sm:gap-5 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700"
            >
              <a
                href="#categories"
                className="hover:text-rose-600 hover:underline decoration-rose-400 decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
              >
                {t.navEvents}
              </a>
              <a
                href="#eligibility"
                className="hover:text-teal-700 hover:underline decoration-teal-400 decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
              >
                {t.navEligibility}
              </a>
              <button
                type="button"
                onClick={onOpenReceiptLookup}
                className="hover:text-purple-700 hover:underline decoration-purple-400 decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2"
              >
                {t.navFindReceipt}
              </button>
            </nav>

            {languageSwitcher}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.navCloseMenu : t.navOpenMenu}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 -mr-1 rounded-xl text-slate-700 hover:bg-amber-100/70 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <nav
              aria-label="Admin navigation"
              className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <span className="text-slate-900 font-semibold whitespace-nowrap shrink-0">
                {t.navAdminConsole}
              </span>
            </nav>
            {languageSwitcher}
            <button
              type="button"
              onClick={() => onSwitchMode('public')}
              className="inline-flex items-center gap-2 px-2.5 sm:px-4 min-h-[36px] sm:min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.navPublicWebsite}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile navigation drawer */}
      {mode === 'public' && mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-amber-200/80 bg-[#FFFDF7] px-4 py-2.5 flex flex-col divide-y divide-amber-100"
        >
          <a
            href="#categories"
            onClick={() => setMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center text-sm font-semibold text-slate-800 hover:text-rose-600"
          >
            {t.navEvents}
          </a>
          <a
            href="#eligibility"
            onClick={() => setMobileMenuOpen(false)}
            className="min-h-[44px] flex items-center text-sm font-semibold text-slate-800 hover:text-teal-700"
          >
            {t.navEligibility}
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenReceiptLookup();
            }}
            className="min-h-[44px] flex items-center text-left text-sm font-semibold text-rose-700 hover:text-rose-800 cursor-pointer"
          >
            {t.navFindReceipt}
          </button>
        </nav>
      )}
    </header>
  );
}
