import { expect, it } from 'vitest';
import { formatDateRange, formatRub, formatRubExact } from './format';
import { requestError, SessionExpired } from './request-error';

it('rounds negative half rubles away from zero while retaining exact detail amounts', () => {
  expect(formatRub(-1250)).toBe('−13\u00a0₽');
  expect(formatRubExact(-1250)).toBe('−12,50\u00a0₽');
});

it('keeps both years when showing a range across New Year', () => {
  expect(formatDateRange('2024-12-31', '2025-01-01')).toMatch(/^31 .*2024 – 1 .*2025$/);
});

it('requires reauthentication on 401 even when the response has a localized error', () => {
  expect(requestError(401, 'Ошибка доступа')).toBeInstanceOf(SessionExpired);
});
it('preserves actionable Russian errors but hides raw server diagnostics', () => {
  expect(requestError(502, 'WB вернул некорректные операции.').message).toBe(
    'WB вернул некорректные операции.',
  );
  expect(requestError(502, 'Internal server error').message).toContain(
    'Сервер временно недоступен',
  );
});
