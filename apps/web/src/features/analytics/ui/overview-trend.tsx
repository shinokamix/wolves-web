import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui';
import { formatDateRange, formatRubExact } from '@/shared/lib/format';
import { formatPercent, type ReportPeriod } from '../model/overview';
import { createTrendChart, type TrendMetric } from './overview-trend.chart';
import { TrendPanel } from './overview-trend.styles';

const metrics = [
  { key: 'sales', label: 'Продажи' },
  { key: 'payout', label: 'К выплате' },
  { key: 'rate', label: 'Удержания, %' },
] satisfies { key: TrendMetric; label: string }[];

export function OverviewTrend({
  periods,
  previous,
}: {
  periods: ReportPeriod[];
  previous?: ReportPeriod[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [metric, setMetric] = useState<TrendMetric>('sales');
  const rateAvailable = periods.filter((period) => period.totals.rate !== null).length >= 2;
  const selectedMetric = metric === 'rate' && !rateAvailable ? 'sales' : metric;

  const comparison =
    selectedMetric === 'rate' &&
    previous &&
    previous.filter((p) => p.totals.rate !== null).length < 2
      ? undefined
      : previous;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const chart = createTrendChart(canvas, selectedMetric, periods, comparison);
    return () => {
      chart.destroy();
    };
  }, [periods, comparison, selectedMetric]);

  return (
    <TrendPanel className="panel" aria-labelledby="trend-title">
      <div className="section-head">
        <h2 id="trend-title">Динамика</h2>
        <div className="chart-metrics" role="group" aria-label="Показатель графика">
          {metrics.map(({ key, label }) => (
            <Button
              key={key}
              variant="ghost"
              aria-pressed={selectedMetric === key}
              disabled={key === 'rate' && !rateAvailable}
              onClick={() => setMetric(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      {comparison && (
        <div className="chart-legend">
          <span>Выбранный период</span>
          <span>Предыдущий</span>
        </div>
      )}
      <div className="chart-canvas">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={metrics.find(({ key }) => key === selectedMetric)?.label}
          aria-describedby="trend-data"
        />
      </div>
      <div className="chart-data">
        <table id="trend-data">
          <caption>Данные графика</caption>
          <thead>
            <tr>
              <th>Период</th>
              <th>Продажи</th>
              <th>К выплате</th>
              <th>Доля удержаний</th>
            </tr>
          </thead>
          <tbody>
            {(comparison ? [...periods, ...comparison] : periods).map(({ start, end, totals }) => (
              <tr key={start}>
                <td>{formatDateRange(start, end)}</td>
                <td>{formatRubExact(totals.sales)}</td>
                <td>{formatRubExact(totals.payout)}</td>
                <td>{totals.rate === null ? '—' : formatPercent(totals.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TrendPanel>
  );
}
