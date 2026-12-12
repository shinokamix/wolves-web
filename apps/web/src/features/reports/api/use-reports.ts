import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, uploadReportFile, type Marketplace } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

export type ReportSummary =
  paths['/api/reports']['get']['responses']['200']['content']['application/json']['reports'][number];

export const REPORTS_QUERY_KEY = ['reports'] as const;

export function useReportsQuery(enabled = true, marketplace: Marketplace = 'wb') {
  return useQuery({
    queryKey: [...REPORTS_QUERY_KEY, marketplace],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports', { params: { query: { marketplace } } });
      if (error || !data) {
        throw new Error(error?.error ?? 'Не удалось загрузить список отчётов');
      }
      return data.reports;
    },
  });
}

export function useUploadReportMutation(marketplace: Marketplace) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (files: File[]) => {
      const invalid = files.find((file) => !file.name.toLowerCase().endsWith('.xlsx'));
      if (invalid) throw new Error(`Выберите файл .xlsx вместо «${invalid.name}».`);
      let processed = 0;
      let created = 0;
      let updated = 0;
      for (const file of files) {
        try {
          const { uploaded } = await uploadReportFile(file, marketplace);
          for (const report of uploaded) {
            if (report.status === 'created') created += 1;
            else updated += 1;
          }
          processed += 1;
        } catch (error) {
          const reason = error instanceof Error ? error.message : 'Ошибка загрузки';
          const progress =
            files.length > 1 ? `Обработано файлов: ${processed} из ${files.length}. ` : '';
          throw new Error(`${progress}«${file.name}». ${reason}`, { cause: error });
        }
      }
      return { created, updated };
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: REPORTS_QUERY_KEY });
    },
  });
}

export type ExpenseCategory = keyof NonNullable<ReportSummary['breakdown']>;

export function useReportOperations(reportId: string, category: ExpenseCategory, offset: number) {
  return useQuery({
    queryKey: [...REPORTS_QUERY_KEY, 'operations', reportId, category, offset],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports/{reportId}/operations', {
        params: { path: { reportId }, query: { category, offset } },
      });
      if (error || !data) throw new Error(error?.error ?? 'Не удалось загрузить операции');
      return data;
    },
  });
}
