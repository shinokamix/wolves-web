import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isFeatureEnabled } from '@/shared/config';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

type Endpoint = paths['/api/analytics/overview']['get'];
export type Overview = Endpoint['responses']['200']['content']['application/json'];
export type Period = NonNullable<NonNullable<Endpoint['parameters']['query']>['period']>;
export type ExpenseCategory = keyof Overview['expenses'];

function taxOption() {
  return isFeatureEnabled('tax-accounting') ? ('true' as const) : undefined;
}

export function useOverview(shopId: string, period: Period) {
  const tax = taxOption();
  const profit = isFeatureEnabled('products') ? 'true' : undefined;
  return useQuery({
    queryKey: ['overview', shopId, period, profit, tax],
    placeholderData: keepPreviousData,
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await api.GET('/api/analytics/overview', {
        params: { query: { period, profit, tax } },
        signal,
      });
      if (!data) throw new Error('Не удалось получить показатели');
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
    placeholderData: keepPreviousData,
    gcTime: 0,
    staleTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await api.GET('/api/analytics/expenses', {
        params: { query: { period, category, offset } },
        signal,
      });
      if (!data) throw new Error('Не удалось получить операции');
      return { ...data, offset };
    },
  });
}

export type Product =
  paths['/api/analytics/products']['get']['responses']['200']['content']['application/json']['rows'][number];

export function useProducts(shopId: string, period: Period) {
  const tax = taxOption();
  return useQuery({
    queryKey: ['products', shopId, period, tax],
    placeholderData: keepPreviousData,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const { data } = await api.GET('/api/analytics/products', {
        params: { query: { period, tax } },
        signal,
      });
      if (!data) throw new Error('Не удалось загрузить товары');
      return data;
    },
  });
}

export type Cost =
  paths['/api/analytics/products/costs']['put']['requestBody']['content']['application/json'];

export function useCosts(shopId: string) {
  return useQuery({
    queryKey: ['product-costs', shopId],
    queryFn: async ({ signal }) => {
      const { data } = await api.GET('/api/analytics/products/costs', { signal });
      if (!data) throw new Error('Не удалось загрузить себестоимость');
      return data;
    },
    select: (rows) => new Map(rows.map((row) => [row.article, row.unitCost])),
  });
}

export function useSaveCost(shopId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: Cost) => {
      const { data } = await api.PUT('/api/analytics/products/costs', { body });
      if (!data) throw new Error('Не удалось сохранить');
      return data;
    },
    onSuccess: async (cost) => {
      void client.invalidateQueries({ queryKey: ['overview', shopId] });
      if (taxOption()) await client.invalidateQueries({ queryKey: ['products', shopId] });
      const queryKey = ['product-costs', shopId];
      await client.cancelQueries({ queryKey });
      client.setQueryData<Cost[]>(queryKey, (rows) =>
        rows?.filter((row) => row.article !== cost.article).concat(cost),
      );
    },
  });
}
