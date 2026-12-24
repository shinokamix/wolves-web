import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

type Endpoint = paths['/api/analytics/overview']['get'];
export type Overview = Endpoint['responses']['200']['content']['application/json'];
export type Period = NonNullable<NonNullable<Endpoint['parameters']['query']>['period']>;
export type ExpenseCategory = keyof Overview['expenses'];

export function useOverview(shopId: string, period: Period) {
  return useQuery({
    queryKey: ['overview', shopId, period],
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/analytics/overview', {
        params: { query: { period } },
        signal,
      });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось получить показатели');
      return data;
    },
  });
}

export function useExpenseDetails(
  shopId: string,
  period: Period,
  category: ExpenseCategory,
  offset: number,
) {
  return useQuery({
    queryKey: ['expenses', shopId, period, category, offset],
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/analytics/expenses', {
        params: { query: { period, category, offset } },
        signal,
      });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось получить операции');
      return data;
    },
  });
}
