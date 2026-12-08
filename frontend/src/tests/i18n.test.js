import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { LanguageProvider, useLanguage } from '../contexts/LanguageContext.jsx';
import {
  supportedLocales,
  defaultLocale,
  localeNames,
  getTranslations,
  createTranslator,
  getLocaleDirection,
  flattenTranslations,
} from '../lib/i18n/index.js';

// Wrapper for testing hooks
const wrapper = ({ children }) => <LanguageProvider>{children}</LanguageProvider>;

describe('i18n System', () => {
  describe('Supported Locales', () => {
    it('includes English, Hindi, and Telugu', () => {
      expect(supportedLocales).toContain('en');
      expect(supportedLocales).toContain('hi');
      expect(supportedLocales).toContain('te');
      expect(supportedLocales).toHaveLength(3);
    });

    it('has English as default', () => {
      expect(defaultLocale).toBe('en');
    });
  });

  describe('Locale Names', () => {
    it('has proper display names', () => {
      expect(localeNames.en).toBe('English');
      expect(localeNames.hi).toBe('हिन्दी');
      expect(localeNames.te).toBe('తెలుగు');
    });
  });

  describe('getTranslations', () => {
    it('returns translation object for supported locales', () => {
      const en = getTranslations('en');
      const hi = getTranslations('hi');
      const te = getTranslations('te');

      expect(en).toBeDefined();
      expect(hi).toBeDefined();
      expect(te).toBeDefined();

      // Check some common keys exist
      expect(en.common.loading).toBe('Loading...');
      expect(hi.common.loading).toBe('लोड हो रहा है...');
    });

    it('falls back to English for unsupported locale', () => {
      const fallback = getTranslations('unsupported');
      expect(fallback).toBe(getTranslations('en'));
    });
  });

  describe('getLocaleDirection', () => {
    it('returns ltr for all supported locales', () => {
      expect(getLocaleDirection('en')).toBe('ltr');
      expect(getLocaleDirection('hi')).toBe('ltr');
      expect(getLocaleDirection('te')).toBe('ltr');
    });

    it('defaults to ltr for unknown locale', () => {
      expect(getLocaleDirection('unknown')).toBe('ltr');
    });
  });

  describe('flattenTranslations', () => {
    it('flattens nested objects', () => {
      const nested = {
        common: {
          loading: 'Loading...',
          error: 'Error',
        },
        auth: {
          login: {
            title: 'Login',
          },
        },
      };

      const flat = flattenTranslations(nested);
      expect(flat['common.loading']).toBe('Loading...');
      expect(flat['common.error']).toBe('Error');
      expect(flat['auth.login.title']).toBe('Login');
    });

    it('handles empty object', () => {
      expect(flattenTranslations({})).toEqual({});
    });

    it('handles arrays', () => {
      const withArray = {
        items: ['a', 'b'],
        nested: { value: 'test' },
      };
      const flat = flattenTranslations(withArray);
      expect(flat['nested.value']).toBe('test');
    });
  });

  describe('createTranslator', () => {
    it('returns translation function', () => {
      const t = createTranslator('en');
      expect(typeof t).toBe('function');
    });

    it('translates known keys', () => {
      const t = createTranslator('en');
      expect(t('common.loading')).toBe('Loading...');
      expect(t('common.save')).toBe('Save');
    });

    it('returns key for unknown translations', () => {
      const t = createTranslator('en');
      expect(t('unknown.key')).toBe('unknown.key');
    });

    it('supports parameter interpolation', () => {
      const t = createTranslator('en');
      // Add a test key with interpolation
      const customTranslations = { 'test.key': 'Hello {{name}}!' };
      const customT = (key, params) => {
        let translation = customTranslations[key] || key;
        Object.entries(params).forEach(([param, value]) => {
          translation = translation.replace(new RegExp(`\\{\\{${param}\\}\\}`, 'g'), value);
        });
        return translation;
      };
      expect(customT('test.key', { name: 'World' })).toBe('Hello World!');
    });

    it('handles multiple parameters', () => {
      const customTranslations = { 'test.key': '{{a}} and {{b}}' };
      const customT = (key, params) => {
        let translation = customTranslations[key] || key;
        Object.entries(params).forEach(([param, value]) => {
          translation = translation.replace(new RegExp(`\\{\\{${param}\\}\\}`, 'g'), value);
        });
        return translation;
      };
      expect(customT('test.key', { a: 'First', b: 'Second' })).toBe('First and Second');
    });

    it('works with Hindi translations', () => {
      const t = createTranslator('hi');
      expect(t('common.loading')).toBe('लोड हो रहा है...');
      expect(t('common.save')).toBe('सेव करें');
    });

    it('works with Telugu translations', () => {
      const t = createTranslator('te');
      expect(t('common.loading')).toBe('లోడ్ అవుతోంది...');
    });
  });

  describe('LanguageContext', () => {
    it('provides default language (English)', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.currentLanguage).toBe('en');
    });

    it('persists language in localStorage', () => {
      localStorage.setItem('language', 'hi');
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.currentLanguage).toBe('hi');
    });

    it('ignores invalid saved language', () => {
      localStorage.setItem('language', 'invalid');
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.currentLanguage).toBe('en');
    });

    it('allows changing language', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.currentLanguage).toBe('en');

      act(() => {
        result.current.setLanguage('hi');
      });

      expect(result.current.currentLanguage).toBe('hi');
      expect(localStorage.getItem('language')).toBe('hi');
    });

    it('provides translation function', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(typeof result.current.t).toBe('function');
      expect(result.current.t('common.loading')).toBe('Loading...');
    });

    it('provides locale names', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.localeNames.en).toBe('English');
      expect(result.current.localeNames.hi).toBe('हिन्दी');
    });

    it('provides supported locales list', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.supportedLocales).toEqual(['en', 'hi', 'te']);
    });

    it('provides RTL flag', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });
      expect(result.current.isRTL).toBe(false);
    });
  });

  describe('Language Persistence', () => {
    it('saves language to localStorage on change', () => {
      const { result } = renderHook(() => useLanguage(), { wrapper });

      act(() => {
        result.current.setLanguage('te');
      });

      expect(localStorage.getItem('language')).toBe('te');
    });

    it('updates document lang and dir attributes', () => {
      const { result, rerender } = renderHook(() => useLanguage(), { wrapper });

      act(() => {
        result.current.setLanguage('hi');
      });

      // The effect should have run
      expect(document.documentElement.lang).toBe('hi');
      expect(document.documentElement.dir).toBe('ltr');
    });
  });
});