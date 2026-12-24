import React, { useEffect, useRef } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
} from 'chart.js';
import { formatDateRange, formatRubExact } from '@/shared/lib/format';
import type { Overview } from '../api/use-analytics';
import { metrics, type Metric } from '../model/overview';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
);

type Props = {
  metric: Metric;
  trend: Overview['current']['trend'];
  day: number | null;
  onDay: (day: number | null) => void;
};

function createChart(
  canvas: HTMLCanvasElement,
  { metric, trend }: Pick<Props, 'metric' | 'trend'>,
) {
  const styles = getComputedStyle(canvas);
  const ink = styles.getPropertyValue('--text').trim();
  const muted = styles.getPropertyValue('--muted').trim();
  const bars = metric !== 'sales' && metric !== 'payout';
  const orders = metric === 'orders';
  return new Chart<'line' | 'bar', number[], string>(canvas, {
    type: bars ? 'bar' : 'line',
    data: {
      labels: trend.map(({ start }) => `${start.slice(8)}.${start.slice(5, 7)}`),
      datasets: [
        {
          data: trend.map(({ totals }) => (totals[metric] ?? 0) / (orders ? 1 : 100)),
          borderColor: ink,
          borderWidth: bars ? 0 : 2,
          clip: bars ? 0 : false,
          borderJoinStyle: 'round',
          borderRadius: 4,
          maxBarThickness: 44,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: ink,
          hoverBackgroundColor: ink,
          fill: bars ? false : 'start',
          backgroundColor: bars
            ? muted
            : ({ chart }: { chart: Chart }) => {
                const gradient = chart.ctx.createLinearGradient(0, 0, 0, chart.height);
                gradient.addColorStop(0, ink + '38');
                gradient.addColorStop(1, ink + '00');
                return gradient;
              },
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      events: [],
      layout: { padding: 6 },
      scales: {
        x: { display: false },
        y: { display: false, beginAtZero: bars },
      },
    },
    plugins: [
      {
        id: 'day-marker',
        beforeDatasetsDraw(chart) {
          const active = chart.getActiveElements()[0];
          if (!active) return;
          const { ctx, chartArea } = chart;
          ctx.save();
          ctx.strokeStyle = muted;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(active.element.x, chartArea.top);
          ctx.lineTo(active.element.x, chartArea.bottom);
          ctx.stroke();
          ctx.restore();
        },
      },
    ],
  });
}

export function OverviewTrend({ metric, trend, day, onDay }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const chart = useRef<ReturnType<typeof createChart> | null>(null);
  useEffect(() => {
    if (!canvas.current) return undefined;
    const instance = createChart(canvas.current, { metric, trend });
    chart.current = instance;
    return () => {
      instance.destroy();
      chart.current = null;
    };
  }, [metric, trend]);
  useEffect(() => {
    const instance = chart.current;
    if (!instance) return;
    instance.setActiveElements(day === null ? [] : [{ datasetIndex: 0, index: day }]);
    instance.draw();
  }, [day, metric, trend]);

  const last = trend.length - 1;
  const select = (index: number) => onDay(Math.max(0, Math.min(index, last)));
  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const index = chart.current?.scales.x?.getValueForPixel(event.nativeEvent.offsetX);
    if (index !== undefined) select(index);
  }
  const active = trend[day ?? 0];
  const amount = active?.totals[metric];
  return (
    <div className="plot">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="slider"
        aria-label={`${metrics[metric]} по дням`}
        aria-valuemin={1}
        aria-valuemax={trend.length}
        aria-valuenow={(day ?? 0) + 1}
        aria-valuetext={
          active && amount != null
            ? `${formatDateRange(active.start, active.end)}, ${metric === 'orders' ? `${amount} шт.` : formatRubExact(amount)}`
            : undefined
        }
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') onDay(null);
        }}
        onBlur={() => onDay(null)}
        onKeyDown={(event) => {
          switch (event.key) {
            case 'ArrowRight':
            case 'ArrowUp':
              select((day ?? -1) + 1);
              break;
            case 'ArrowLeft':
            case 'ArrowDown':
              select((day ?? trend.length) - 1);
              break;
            case 'Home':
              select(0);
              break;
            case 'End':
              select(last);
              break;
            case 'Escape':
              onDay(null);
              break;
            default:
              return;
          }
          event.preventDefault();
        }}
      />
    </div>
  );
}
