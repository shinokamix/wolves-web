import createClient from 'openapi-fetch';
import { apiBase } from '@/shared/config';
import type { paths } from './schema';

export const api = createClient<paths>({
  baseUrl: apiBase(),
  credentials: 'include',
});

export type UploadReportsResponse =
  paths['/api/reports/upload']['post']['responses']['200']['content']['application/json'];
export type Marketplace = UploadReportsResponse['uploaded'][number]['marketplace'];

function readApiError(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('error' in body) || typeof body.error !== 'string') {
    return null;
  }
  const firstDetail =
    'details' in body && Array.isArray(body.details) && typeof body.details[0] === 'string'
      ? body.details[0]
      : null;
  return firstDetail ? `${body.error}: ${firstDetail}` : body.error;
}

function isUploadResponse(value: unknown): value is UploadReportsResponse {
  return Boolean(
    value && typeof value === 'object' && 'uploaded' in value && Array.isArray(value.uploaded),
  );
}

export async function uploadReportFile(
  file: File,
  marketplace: Marketplace,
): Promise<UploadReportsResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('marketplace', marketplace);

  const response = await fetch(`${apiBase()}/api/reports/upload`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readApiError(body) ?? 'Не удалось загрузить файл отчёта');
  }
  if (!isUploadResponse(body)) {
    throw new Error('Неожиданный ответ сервера при загрузке файла');
  }
  return body;
}
