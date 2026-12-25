import React, { useEffect, useRef, useState } from 'react';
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
import styled from '@emotion/styled';
import { Card } from './card';
import { formatRub, formatRubExact } from '../lib/format';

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

const Tile = styled(Card)`
  container-type: inline-size;
  width: 100%;
  padding: clamp(14px, 2.4cqw, 24px);
  box-shadow: none;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  & h2 {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
    font-weight: 400;
    letter-spacing: -0.025em;
  }
  strong {
    display: block;
    font-size: clamp(15px, 10.4cqw, 32px);
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.045em;
    margin-top: 5px;
  }
  .plot {
    position: relative;
    height: clamp(86px, 29cqw, 145px);
    margin: 14px -5px 6px;
  }
  canvas {
    touch-action: pan-y;
    cursor: crosshair;
  }
  canvas:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    color: var(--muted);
    font-size: 11px;
  }
  footer b {
    color: var(--text);
    font-weight: 500;
  }

  @container (max-width:680px) {
    padding: 12px;
  }
  @container (max-width:510px) {
    padding: 10px;
  }
  @container (max-width:320px) {
    & h2 {
      font-size: 12px;
    }
    .plot {
      height: 78px;
      margin-top: 9px;
    }
    footer {
      font-size: 10px;
      gap: 2px;
    }
    footer:has(b) span {
      visibility: hidden;
    }
  }
  @container (max-width:240px) {
    strong {
      font-size: clamp(13px, 11.5cqw, 22px);
    }
  }
`;

type Props = {
  title: string;
  type: 'line' | 'bar';
  value?: number;
  unit?: string;
  points: { label: string; value: number }[];
  selected?: number | null;
  onSelect?: (index: number | null) => void;
};

function createChart(canvas: HTMLCanvasElement, type: Props['type'], points: Props['points']) {
  const styles = getComputedStyle(canvas);
  const ink = styles.getPropertyValue('--text').trim();
  const muted = styles.getPropertyValue('--muted').trim();
  const bars = type === 'bar';
  return new Chart<'line' | 'bar', number[], string>(canvas, {
    type,
    data: {
      labels: points.map((point) => point.label),
      datasets: [
        {
          data: points.map((point) => point.value),
          borderColor: ink,
          borderWidth: bars ? 0 : 2,
          clip: bars ? 0 : false,
          borderJoinStyle: 'round',
          borderRadius: 4,
          maxBarThickness: 44,
          pointRadius: points.length === 1 ? 4 : 0,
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
        id: 'point-marker',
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

export function ChartCard({ title, type, value, unit, points, selected, onSelect }: Props) {
  const [localIndex, setLocalIndex] = useState<number | null>(null);
  const index = selected === undefined ? localIndex : selected;
  const setIndex = onSelect ?? setLocalIndex;
  const active = index === null ? undefined : points[index];
  const sliderPoint = active ?? points[0];
  const amount = active?.value ?? value;
  function format(number: number, exact = false) {
    if (unit === '₽')
      return exact ? formatRubExact(Math.round(number * 100)) : formatRub(Math.round(number * 100));
    return number.toLocaleString('ru-RU') + (unit ? ' ' + unit : '');
  }
  const canvas = useRef<HTMLCanvasElement>(null);
  const chart = useRef<ReturnType<typeof createChart> | null>(null);
  useEffect(() => {
    if (!canvas.current) return undefined;
    const instance = createChart(canvas.current, type, points);
    chart.current = instance;
    return () => {
      instance.destroy();
      chart.current = null;
    };
  }, [type, points]);
  useEffect(() => {
    const instance = chart.current;
    if (!instance) return;
    instance.setActiveElements(index === null ? [] : [{ datasetIndex: 0, index }]);
    instance.draw();
  }, [index, type, points]);

  const last = points.length - 1;
  const select = (next: number) => setIndex(Math.max(0, Math.min(next, last)));
  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const position = chart.current?.scales.x?.getValueForPixel(event.nativeEvent.offsetX);
    if (position !== undefined) select(position);
  }
  return (
    <Tile aria-label={title}>
      <h2>{title}</h2>
      <strong title={amount === undefined ? undefined : format(amount, true)}>
        {amount === undefined ? '—' : format(amount)}
      </strong>
      <div className="plot">
        <canvas
          ref={canvas}
          tabIndex={0}
          role="slider"
          aria-label={title}
          aria-valuemin={1}
          aria-valuemax={points.length}
          aria-valuenow={(index ?? 0) + 1}
          aria-valuetext={sliderPoint && `${sliderPoint.label}, ${format(sliderPoint.value, true)}`}
          onPointerDown={point}
          onPointerMove={point}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setIndex(null);
          }}
          onBlur={() => setIndex(null)}
          onKeyDown={(event) => {
            switch (event.key) {
              case 'ArrowRight':
              case 'ArrowUp':
                select((index ?? -1) + 1);
                break;
              case 'ArrowLeft':
              case 'ArrowDown':
                select((index ?? points.length) - 1);
                break;
              case 'Home':
                select(0);
                break;
              case 'End':
                select(last);
                break;
              case 'Escape':
                setIndex(null);
                break;
              default:
                return;
            }
            event.preventDefault();
          }}
        />
      </div>
      <footer>
        <span>{points[0]?.label}</span>
        {active && <b>{active.label}</b>}
        <span>{points.at(-1)?.label}</span>
      </footer>
    </Tile>
  );
}
