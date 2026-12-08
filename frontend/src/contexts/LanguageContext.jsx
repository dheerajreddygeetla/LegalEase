import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { LANGUAGES } from '../utils/constants';
import {
  supportedLocales,
  defaultLocale,
  localeNames,
  getTranslations,
  createTranslator,
  getLocaleDirection,
} from '../lib/i18n/index.js';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    const saved = localStorage.getItem('language');
    return supportedLocales.includes(saved) ? saved : defaultLocale;
  });

  useEffect(() => {
    localStorage.setItem('language', currentLanguage);
    // Set document direction for RTL support
    document.documentElement.dir = getLocaleDirection(currentLanguage);
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  // Create translator function with memoization
  const t = useMemo(() => createTranslator(currentLanguage), [currentLanguage]);

  const value = useMemo(
    () => ({
      currentLanguage,
      setLanguage: setCurrentLanguage,
      t,
      languages: LANGUAGES,
      localeNames,
      supportedLocales,
      isRTL: getLocaleDirection(currentLanguage) === 'rtl',
    }),
    [currentLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};