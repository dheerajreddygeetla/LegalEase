import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as schemeService from '../services/schemeService';

export const useSchemes = (params = {}) => {
  return useQuery({
    queryKey: ['schemes', params],
    queryFn: () => schemeService.getSchemes(params),
    select: (response) => response.data.data || [],
    placeholderData: (previousData) => previousData,
  });
};

export const useSchemeCategories = () => {
  return useQuery({
    queryKey: ['schemes', 'categories'],
    queryFn: schemeService.getCategories,
    select: (response) => response.data.data || [],
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

export const useSchemeStates = () => {
  return useQuery({
    queryKey: ['schemes', 'states'],
    queryFn: schemeService.getStates,
    select: (response) => response.data.data || [],
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

export const useScheme = (id) => {
  return useQuery({
    queryKey: ['schemes', id],
    queryFn: () => schemeService.getScheme(id),
    select: (response) => response.data.data,
    enabled: !!id,
  });
};

export const useRecommendSchemes = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (profile) => schemeService.recommendSchemes(profile),
    onSuccess: (response) => {
      queryClient.setQueryData(['schemes', 'recommendations'], response.data.data || []);
    },
  });
};

export const useCheckEligibility = () => {
  return useMutation({
    mutationFn: ({ schemeId, profile }) => schemeService.checkEligibility(schemeId, profile),
  });
};

export const useToggleBookmark = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (schemeId) => schemeService.toggleBookmark(schemeId),
    onSuccess: (response, schemeId) => {
      queryClient.invalidateQueries({ queryKey: ['schemes', 'bookmarked'] });
      queryClient.invalidateQueries({ queryKey: ['schemes', schemeId] });
    },
  });
};

export const useBookmarkedSchemes = () => {
  return useQuery({
    queryKey: ['schemes', 'bookmarked'],
    queryFn: schemeService.getBookmarkedSchemes,
    select: (response) => response.data.data || [],
  });
};