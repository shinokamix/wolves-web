import { isToolMessage, type BaseMessage } from '@langchain/core/messages';
import { metric, type Metric } from '../reports/index.js';
import type { Evidence } from './tools/reports.js';
import type { Turn } from './agent.schema.js';
import { AnalystError } from './agent.model.js';

const labels: Record<Metric, string> = {
  sales: 'Продажи за вычетом возвратов',
  payout: 'К выплате',
  expenses: 'Расходы WB',
  returns: 'Возвраты и сторно продаж',
  commission: 'Комиссия',
  logistics: 'Логистика',
  storage: 'Хранение',
  acceptance: 'Приёмка',
  penalties: 'Штрафы',
  deductions: 'Удержания',
  adjustments: 'Корректировки',
  unclassified: 'Нераспознанные операции',
};
const currency = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const money = (kopecks: number) => currency.format(kopecks / 100);

function isEvidence(value: unknown): value is Evidence {
  return (
    typeof value === 'object' &&
    value !== null &&
    'ref' in value &&
    typeof value.ref === 'string' &&
    'result' in value
  );
}
function display({ result }: Evidence) {
  const rows: Turn['rows'] = [];
  if (typeof result === 'string') return { text: result, rows };
  if (!('rows' in result)) {
    const text = result.periods.length
      ? [
          'Периоды WB: ' + result.periods.join(', ') + '.',
          `Артикулов: ${result.products}. Отчётов без детализации: ${result.missingBreakdown}. Нераспознанных операций: ${result.unclassified}.`,
          result.completeOperations ? '' : 'Операции загружены не полностью.',
        ]
          .filter(Boolean)
          .join('\n')
      : 'Загруженных отчётов WB пока нет.';
    return { text, rows };
  }
  const periods = (sources: typeof result.sources) =>
    [...new Set(sources.map((s) => s.periodStart + ' — ' + s.periodEnd))].join(', ');
  const lines: string[] =
    result.groupBy === 'period' && result.rows.length > 0 ? [] : [periods(result.sources)];
  if (result.previousSources?.length)
    lines.push('В сравнении с ' + periods(result.previousSources));
  for (const filter of result.filters ?? []) {
    const field = { current: '', previous: ' за прошлый период', delta: ' (изменение)' }[
      filter.field
    ];
    const op = { gt: '>', lt: '<', eq: '=' }[filter.op];
    lines.push(`Отбор: ${labels[filter.metric]}${field} ${op} ${currency.format(filter.value)}`);
  }
  if (!result.totalRows) lines.push('По заданным условиям ничего не найдено.');
  for (const item of result.rows) {
    const values = [];
    for (const key of metric.options) {
      const value = item.current[key];
      if (value === undefined) continue;
      const previous = item.previous?.[key],
        delta = item.delta?.[key];
      const label = item.label + ' · ' + labels[key];
      if (previous !== undefined && delta !== undefined) {
        values.push(
          `${labels[key]}: ${money(previous)} → ${money(value)} (${delta > 0 ? '+' : ''}${money(delta)})`,
        );
        rows.push({ label: label + ' · было', kopecks: previous });
      } else values.push(labels[key] + ': ' + money(value));
      rows.push({ label, kopecks: value });
    }
    lines.push(item.label + '\n' + values.join('\n'));
  }
  if (result.offset || result.rows.length < result.totalRows)
    lines.push(
      `Показано ${result.offset + 1}–${result.offset + result.rows.length} из ${result.totalRows}.`,
    );
  lines.push(...result.warnings);
  return { text: lines.join('\n'), rows };
}

export function answerFrom(messages: BaseMessage[], memoryChanged: boolean) {
  const evidence = messages
    .filter(isToolMessage)
    .map(({ artifact }) => artifact)
    .filter(isEvidence);
  const text = messages.at(-1)?.text.trim() ?? '';
  const references = new Map<string, boolean>();
  let summary = text
    .replace(/\[\[([A-Z])(:chart)?\]\]/gu, (token: string, ref: string, chart?: string) => {
      if (!evidence.some((item) => item.ref === ref)) return token;
      references.set(ref, Boolean(chart) || Boolean(references.get(ref)));
      return '';
    })
    .trim();
  const last = evidence.at(-1);
  const chosen = evidence.filter((item) => references.has(item.ref));
  // Keep the underlying calculations visible if the model repeats unverified amounts.
  const invalid = /\[\[|[<>]/u.test(summary) || (last && /[\p{N}₽%]/u.test(summary));
  let selected = chosen.length ? chosen : evidence.slice(-1);
  if (invalid) {
    summary = '';
    if (selected.some(({ result }) => typeof result !== 'string' && 'rows' in result))
      selected = evidence.filter(({ result }) => typeof result !== 'string' && 'rows' in result);
  }
  let rows: Turn['rows'] = [];
  const sources: Record<string, string[]> = {};
  // An explanation can use a drill-down while displaying only the main comparison.
  for (const { ref, result } of evidence) {
    if (typeof result === 'string' || !('rows' in result)) continue;
    sources[ref] = [...result.sources, ...(result.previousSources ?? [])].map(
      (source) => source.id,
    );
  }
  const blocks = selected.map((item) => {
    const { text: body, rows: series } = display(item);
    if (references.get(item.ref) && !rows.length) rows = series;
    return body;
  });
  if (selected.some((item) => typeof item.result === 'string')) summary = '';
  const answer = [summary || (memoryChanged ? 'Память магазина обновлена.' : ''), ...blocks]
    .filter(Boolean)
    .join('\n\n');
  if (!answer) throw new AnalystError('format');
  return { answer, rows, sources };
}
