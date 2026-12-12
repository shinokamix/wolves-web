import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';
import { REPORTS_QUERY_KEY } from './use-reports';

type SyncPeriod = paths['/api/reports/sync']['post']['requestBody']['content']['application/json'];
export type SyncStatus =
  paths['/api/reports/sync']['post']['responses']['202']['content']['application/json'];

export function useReportSync(shopId: string, enabled: boolean) {
  const client = useQueryClient();
  const queryKey = ['report-sync', shopId];
  const query = useQuery({
    queryKey,
    enabled,
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }) => {
      const { data, error } = await api.GET('/api/reports/sync', { signal });
      if (error || !data) throw new Error('Не удалось проверить синхронизацию.');
      return data.sync;
    },
    refetchInterval: ({ state }) => {
      if (state.error) return 30000;
      const sync = state.data;
      if (!sync) return false;
      if (sync.status === 'running' || sync.status === 'queued') return 2000;
      if (sync.status === 'waiting')
        return Math.min(300000, Math.max(3000, Date.parse(sync.nextRequestAt) - Date.now()));
      return false;
    },
  });
  const lastSuccess = query.data?.lastSuccessAt;
  useEffect(() => {
    if (lastSuccess) void client.invalidateQueries({ queryKey: REPORTS_QUERY_KEY });
  }, [client, lastSuccess]);

  const start = useMutation({
    mutationFn: async (body: SyncPeriod) => {
      const { data, error } = await api.POST('/api/reports/sync', { body }).catch(() => {
        throw new Error('Нет связи с сервером. Проверьте подключение.');
      });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось запустить синхронизацию.');
      return data;
    },
    onSuccess: async (sync) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, sync);
    },
    onError: () => client.invalidateQueries({ queryKey }),
  });
  return { query, start };
}
