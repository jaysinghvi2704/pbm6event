import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  EN_TRANSLATIONS,
  HI_TRANSLATIONS,
  localizeServerMessage,
  type AppLanguage,
  type TranslationDictionary,
} from './translations';

const STORAGE_KEY = 'pbm_portal_lang';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  t: TranslationDictionary;
  localizeError: (msg: string | null | undefined) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  t: EN_TRANSLATIONS,
  localizeError: (msg) => msg || '',
});

function readStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(readStoredLanguage);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage failures in restricted browser modes
    }
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const localizeError = useCallback(
    (msg: string | null | undefined) => localizeServerMessage(msg, lang),
    [lang]
  );

  const t = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, localizeError }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
