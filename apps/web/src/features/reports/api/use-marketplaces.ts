import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';
import type { AddedMarketplace, ApiMarketplace } from '../model/marketplaces';
import { REPORTS_QUERY_KEY } from './use-reports';

const marketplacesKey = ['marketplaces'] as const;
type Credentials =
  paths['/api/reports/marketplaces/{marketplace}']['put']['requestBody']['content']['application/json']['credentials'];
type SyncPeriod =
  paths['/api/reports/marketplaces/{marketplace}/sync']['post']['requestBody']['content']['application/json'];

export function useMarketplaces(enabled: boolean) {
  return useQuery({
    queryKey: marketplacesKey,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports/marketplaces');
      if (!data) throw new Error(error?.error ?? 'Не удалось загрузить список площадок.');
      return data;
    },
  });
}

export function useSaveMarketplace(marketplace: AddedMarketplace['marketplace']) {
  const client = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: async (credentials: Credentials) => {
      const { data, error } = await api.PUT('/api/reports/marketplaces/{marketplace}', {
        params: { path: { marketplace } },
        body: { credentials },
      });
      if (!data)
        throw new Error(error?.details?.[0] ?? error?.error ?? 'Не удалось сохранить площадку.');
      return data;
    },
    onSettled: async () => client.invalidateQueries({ queryKey: marketplacesKey }),
  });
}

export function useMarketplaceSync(marketplace: ApiMarketplace) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (period: SyncPeriod) => {
      const { data, error } = await api.POST('/api/reports/marketplaces/{marketplace}/sync', {
        params: { path: { marketplace } },
        body: period,
      });
      if (!data)
        throw new Error(error?.details?.[0] ?? error?.error ?? 'Не удалось получить отчёт.');
      return data;
    },
    onSettled: async (result) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: marketplacesKey }),
        result?.status === 'completed' && client.invalidateQueries({ queryKey: REPORTS_QUERY_KEY }),
      ]);
    },
  });
}
