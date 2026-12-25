import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isFeatureEnabled } from '@/shared/config';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

type Endpoint = paths['/api/analytics/overview']['get'];
export type Overview = Endpoint['responses']['200']['content']['application/json'];
export type Period = NonNullable<NonNullable<Endpoint['parameters']['query']>['period']>;
export type ExpenseCategory = keyof Overview['expenses'];

export function useOverview(shopId: string, period: Period) {
  const profit = isFeatureEnabled('products') ? 'true' : undefined;
  return useQuery({
    queryKey: ['overview', shopId, period, profit],
    placeholderData: keepPreviousData,
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/analytics/overview', {
        params: { query: { period, profit } },
        signal,
      });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось получить показатели');
      return { ...data, period };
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

export type Product =
  paths['/api/analytics/products']['get']['responses']['200']['content']['application/json']['rows'][number];

export function useProducts(shopId: string, period: Period) {
  return useQuery({
    queryKey: ['products', shopId, period],
    placeholderData: keepPreviousData,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/analytics/products', {
        params: { query: { period } },
        signal,
      });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось загрузить товары');
      return data;
    },
  });
}

type Cost =
  paths['/api/analytics/products/costs']['put']['requestBody']['content']['application/json'];

export function useCosts(shopId: string) {
  return useQuery({
    queryKey: ['product-costs', shopId],
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/analytics/products/costs', { signal });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось загрузить себестоимость');
      return data;
    },
    select: (rows) => new Map(rows.map((row) => [row.article, row.unitCost])),
  });
}

export function useSaveCost(shopId: string, onSaved: (article: string, failed: boolean) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: Cost) => {
      const { data, error } = await api.PUT('/api/analytics/products/costs', { body });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось сохранить');
      return data;
    },
    onSettled: (_, error, cost) => onSaved(cost.article, !!error),
    onSuccess: async (cost) => {
      void client.invalidateQueries({ queryKey: ['overview', shopId] });
      const queryKey = ['product-costs', shopId];
      await client.cancelQueries({ queryKey });
      client.setQueryData<Cost[]>(queryKey, (rows) =>
        rows?.filter((row) => row.article !== cost.article).concat(cost),
      );
    },
  });
}
