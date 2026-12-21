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

const shortDate = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export type TrendMetric = 'sales' | 'payout' | 'rate';

export function createTrendChart(
  canvas: HTMLCanvasElement,
  selectedMetric: TrendMetric,
  periods: ReportPeriod[],
  previous?: ReportPeriod[],
  interactive = false,
) {
  const style = getComputedStyle(canvas);
  const surface = style.getPropertyValue('--surface').trim();
  const text = style.getPropertyValue('--text').trim();
  const muted = style.getPropertyValue('--muted').trim();
  const border = style.getPropertyValue('--border').trim();
  const isRate = selectedMetric === 'rate';
  const series = previous ? [periods, previous] : [periods];
  return new Chart(canvas, {
    type: 'line',
    plugins: interactive
      ? [
          {
            id: 'selectedWeek',
            beforeDatasetsDraw(chart) {
              const point = chart.getActiveElements()[0]?.element;
              if (!point) return;
              const { ctx, chartArea } = chart;
              ctx.save();
              ctx.strokeStyle = border;
              ctx.lineWidth = 1;
              ctx.setLineDash([3, 4]);
              ctx.beginPath();
              ctx.moveTo(point.x, point.y);
              ctx.lineTo(point.x, chartArea.bottom);
              ctx.stroke();
              ctx.restore();
            },
          },
        ]
      : [],
    data: {
      labels: periods.map(({ end }) =>
        interactive
          ? shortDate.format(new Date(end)).replace(/\.$/, '')
          : `${end.slice(8)}.${end.slice(5, 7)}`,
      ),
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
          pointRadius: interactive ? 0 : points.length > 32 ? 1.5 : 3,
          pointHoverRadius: 5,
          ...(interactive && {
            pointHoverBackgroundColor: text,
            pointHoverBorderColor: surface,
            pointHoverBorderWidth: 2,
            borderJoinStyle: 'round' as const,
            borderCapStyle: 'round' as const,
            clip: 10,
          }),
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
      ...(interactive && { events: [], layout: { padding: { top: 10, right: 11 } } }),
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      font: { family: style.getPropertyValue('--font-sans').trim(), size: 11 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          ...(interactive && {
            backgroundColor: text,
            titleColor: surface,
            bodyColor: surface,
            padding: 10,
            cornerRadius: 6,
            caretPadding: 7,
            titleFont: { size: 11, weight: 'normal' as const },
            bodyFont: { size: 14, weight: 'bold' as const },
          }),
          displayColors: false,
          callbacks: {
            title: ([item]) => {
              const week = interactive && item && periods[item.dataIndex];
              return week ? formatDateRange(week.start, week.end) : '';
            },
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
              return interactive ? value : `${formatDateRange(start, end)} · ${value}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          afterBuildTicks(axis) {
            if (!interactive) return;
            const count = Math.min(periods.length, Math.max(2, Math.floor(axis.width / 104) + 1));
            axis.ticks = Array.from({ length: count }, (_, index) => ({
              value: Math.round((index * (periods.length - 1)) / (count - 1)),
            }));
          },
          ticks: {
            color: muted,
            maxRotation: 0,
            autoSkip: !interactive,
            align: interactive ? 'inner' : 'center',
            padding: interactive ? 8 : 3,
          },
        },
        y: {
          beginAtZero: !interactive && !isRate,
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
