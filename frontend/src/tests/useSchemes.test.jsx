import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useSchemes, useSchemeCategories, useSchemeStates, useRecommendSchemes, useCheckEligibility } from '../hooks/useSchemes.js';

// Mock the scheme service
vi.mock('../services/schemeService', () => ({
  getSchemes: vi.fn(),
  getCategories: vi.fn(),
  getStates: vi.fn(),
  recommendSchemes: vi.fn(),
  checkEligibility: vi.fn(),
  toggleBookmark: vi.fn(),
  getBookmarkedSchemes: vi.fn(),
}));

import * as schemeService from '../services/schemeService';

// Create a wrapper for React Query
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useSchemes hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useSchemes', () => {
    it('fetches schemes with params', async () => {
      const mockSchemes = [
        { _id: '1', name: 'Scheme 1', categoryTag: 'Agriculture' },
        { _id: '2', name: 'Scheme 2', categoryTag: 'Healthcare' },
      ];
      schemeService.getSchemes.mockResolvedValue({ data: { data: mockSchemes } });

      const { result } = renderHook(() => useSchemes({ state: 'Karnataka' }), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockSchemes);
      expect(schemeService.getSchemes).toHaveBeenCalledWith({ state: 'Karnataka' });
    });

    it('returns empty array on error', async () => {
      schemeService.getSchemes.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useSchemes(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.data).toEqual([]);
    });
  });

  describe('useSchemeCategories', () => {
    it('fetches categories', async () => {
      const mockCategories = [
        { name: 'Agriculture', count: 5 },
        { name: 'Healthcare', count: 3 },
      ];
      schemeService.getCategories.mockResolvedValue({ data: { data: mockCategories } });

      const { result } = renderHook(() => useSchemeCategories(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockCategories);
    });
  });

  describe('useSchemeStates', () => {
    it('fetches states', async () => {
      const mockStates = ['Karnataka', 'Maharashtra', 'Tamil Nadu'];
      schemeService.getStates.mockResolvedValue({ data: { data: mockStates } });

      const { result } = renderHook(() => useSchemeStates(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data).toEqual(mockStates);
    });
  });

  describe('useRecommendSchemes', () => {
    it('calls recommendSchemes mutation', async () => {
      const mockRecommendations = [
        { scheme: { _id: '1', name: 'Scheme 1' }, matchPercentage: 90, status: 'Directly Eligible' },
      ];
      schemeService.recommendSchemes.mockResolvedValue({ data: { data: mockRecommendations } });

      const { result } = renderHook(() => useRecommendSchemes(), {
        wrapper: createWrapper(),
      });

      const profile = { age: 25, state: 'Karnataka', occupation: 'Engineer' };
      await result.current.mutateAsync(profile);

      expect(schemeService.recommendSchemes).toHaveBeenCalledWith(profile);
    });
  });

  describe('useCheckEligibility', () => {
    it('calls checkEligibility mutation', async () => {
      const mockResult = {
        isEligible: true,
        matchPercentage: 85,
        checks: [{ criterion: 'Age', passed: true }],
      };
      schemeService.checkEligibility.mockResolvedValue({ data: { data: mockResult } });

      const { result } = renderHook(() => useCheckEligibility(), {
        wrapper: createWrapper(),
      });

      const response = await result.current.mutateAsync({
        schemeId: 'scheme-1',
        profile: { age: 25 },
      });

      expect(schemeService.checkEligibility).toHaveBeenCalledWith('scheme-1', { age: 25 });
      expect(response.data.data).toEqual(mockResult);
    });
  });
});