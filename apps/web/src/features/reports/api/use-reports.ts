import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, uploadReportFile, type UploadReportsResponse } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';

export type ReportSummary =
  paths['/api/reports']['get']['responses']['200']['content']['application/json']['reports'][number];
export type UploadedReportItem = UploadReportsResponse['uploaded'][number];

export const REPORTS_QUERY_KEY = ['reports'] as const;

export function useReportsQuery(enabled = true) {
  return useQuery({
    queryKey: REPORTS_QUERY_KEY,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports');
      if (error || !data) {
        throw new Error(error?.error ?? 'Не удалось загрузить список отчётов');
      }
      return data.reports;
    },
  });
}

export function useUploadReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (files: File[]) => {
      const uploaded: UploadedReportItem[] = [];
      for (const file of files) {
        const result = await uploadReportFile(file);
        uploaded.push(...result.uploaded);
      }
      return uploaded;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: REPORTS_QUERY_KEY });
    },
  });
}
