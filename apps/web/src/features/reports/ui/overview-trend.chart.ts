import {
  Chart,
  type ScriptableLineSegmentContext,
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { formatDateRange, formatRubExact } from '@/shared/lib/format';
import { formatPercent, isNextPeriod, type ReportPeriod } from '../model/overview';

Chart.register(CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip);
const compactRub = new Intl.NumberFormat('ru-RU', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export type TrendMetric = 'sales' | 'payout' | 'rate';

export function createTrendChart(
  canvas: HTMLCanvasElement,
  selectedMetric: TrendMetric,
  periods: ReportPeriod[],
  previous?: ReportPeriod[],
) {
  const style = getComputedStyle(canvas);
  const text = style.getPropertyValue('--text').trim();
  const muted = style.getPropertyValue('--muted').trim();
  const border = style.getPropertyValue('--border').trim();
  const isRate = selectedMetric === 'rate';
  const series = previous ? [periods, previous] : [periods];
  return new Chart(canvas, {
    type: 'line',
    data: {
      labels: periods.map(({ end }) => `${end.slice(8)}.${end.slice(5, 7)}`),
      datasets: series.map((points, index) => {
        const color = index === 0 ? text : muted;
        return {
          data: points.map(({ totals }) =>
            selectedMetric === 'rate' ? totals.rate : totals[selectedMetric] / 100,
          ),
          borderColor: color,
          backgroundColor: color,
          borderWidth: index === 0 ? 2 : 1.5,
          borderDash: index === 0 ? [] : [5, 5],
          pointRadius: points.length > 32 ? 1.5 : 3,
          pointHoverRadius: 5,
          segment: {
            borderColor: ({ p0DataIndex, p1DataIndex }: ScriptableLineSegmentContext) => {
              const before = points[p0DataIndex];
              const after = points[p1DataIndex];
              return before && after && isNextPeriod(before, after) ? color : 'transparent';
            },
          },
        };
      }),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      font: { family: style.getPropertyValue('--font-sans').trim(), size: 11 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          displayColors: false,
          callbacks: {
            title: () => '',
            label: ({ datasetIndex, dataIndex }) => {
              const point = series[datasetIndex]?.[dataIndex];
              if (!point) return '';
              const { start, end, totals } = point;
              const value =
                selectedMetric === 'rate'
                  ? totals.rate === null
                    ? '—'
                    : formatPercent(totals.rate)
                  : formatRubExact(totals[selectedMetric]);
              return `${formatDateRange(start, end)} · ${value}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { color: muted, maxRotation: 0 },
        },
        y: {
          beginAtZero: !isRate,
          border: { display: false },
          grid: { color: border, lineWidth: 0.5 },
          ticks: {
            color: muted,
            maxTicksLimit: 5,
            precision: isRate ? 1 : 2,
            callback: (value) =>
              isRate ? formatPercent(Number(value)) : `${compactRub.format(Number(value))} ₽`,
          },
        },
      },
    },
  });
}
