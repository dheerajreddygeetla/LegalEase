// i18n configuration for LegalEase AI
import en from './locales/en.json';
import hi from './locales/hi.json';
import te from './locales/te.json';

const locales = {
  en,
  hi,
  te,
};

export const supportedLocales = Object.keys(locales);
export const defaultLocale = 'en';

export const localeNames = {
  en: 'English',
  hi: 'हिन्दी',
  te: 'తెలుగు',
};

export const localeDirections = {
  en: 'ltr',
  hi: 'ltr',
  te: 'ltr',
};

export function getTranslations(locale) {
  return locales[locale] || locales[defaultLocale];
}

export function getLocaleDirection(locale) {
  return localeDirections[locale] || 'ltr';
}

// Flatten nested translation keys for easier access
export function flattenTranslations(obj, prefix = '') {
  const result = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const newKey = prefix ? `${prefix}.${key}` : key;
      if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
        Object.assign(result, flattenTranslations(obj[key], newKey));
      } else {
        result[newKey] = obj[key];
      }
    }
  }
  return result;
}

// Create a translation function that supports interpolation
export function createTranslator(locale) {
  const translations = flattenTranslations(getTranslations(locale));

  return function t(key, params = {}) {
    let translation = translations[key] || key;

    // Simple interpolation: {{param}} -> value
    Object.entries(params).forEach(([param, value]) => {
      translation = translation.replace(new RegExp(`\\{\\{${param}\\}\\}`, 'g'), value);
    });

    return translation;
  };
}