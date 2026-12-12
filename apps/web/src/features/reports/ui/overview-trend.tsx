import React, { useEffect, useRef, useState } from 'react';
import { ChartLineUp } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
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
  onShowHistory,
  selectedIndex,
  onSelectPeriod,
}: {
  periods: ReportPeriod[];
  previous?: ReportPeriod[];
  onShowHistory?: () => void;
  selectedIndex?: number;
  onSelectPeriod?: (index: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<ReturnType<typeof createTrendChart> | null>(null);
  const selected = selectedIndex === undefined ? undefined : periods[selectedIndex];
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const interactive = Boolean(onSelectPeriod);
  const [metric, setMetric] = useState<TrendMetric>('sales');
  const [showTooltip, setShowTooltip] = useState(false);
  const hasHistory = periods.length >= 2;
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
    if (!canvas || !hasHistory) return undefined;
    const chart = createTrendChart(canvas, selectedMetric, periods, comparison, interactive);
    chartRef.current = chart;
    return () => {
      chartRef.current = null;
      chart.destroy();
    };
  }, [periods, comparison, selectedMetric, hasHistory, interactive]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || selectedIndex === undefined) return;
    const active = [{ datasetIndex: 0, index: selectedIndex }];
    chart.setActiveElements(active);
    chart.tooltip?.setActiveElements(showTooltip ? active : [], { x: 0, y: 0 });
    chart.draw();
  }, [selectedIndex, periods, selectedMetric, comparison, showTooltip]);

  function selectAtPointer(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary) return;
    if (event.pointerType === 'touch') {
      if (event.type === 'pointerdown') {
        touchStart.current = { x: event.clientX, y: event.clientY };
        return;
      }
      const start = touchStart.current;
      if (event.type === 'pointerup') touchStart.current = null;
      if (!start) return;
      const dx = Math.abs(event.clientX - start.x);
      const dy = Math.abs(event.clientY - start.y);
      if (dy > dx && dy > 6) {
        touchStart.current = null;
        return;
      }
      if (event.type === 'pointermove' && dx < 6) return;
    }
    const chart = chartRef.current;
    const axis = chart?.scales.x;
    if (!axis || !chart || !onSelectPeriod) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - bounds.left) * chart.width) / bounds.width;
    const index = axis.getValueForPixel(position);
    if (index === undefined) return;
    const next = Math.max(0, Math.min(periods.length - 1, index));
    setShowTooltip(true);
    if (next !== selectedIndex) onSelectPeriod(next);
  }

  function selectByKey(event: React.KeyboardEvent<HTMLCanvasElement>) {
    if (selectedIndex === undefined || !onSelectPeriod) return;
    const last = periods.length - 1;
    switch (event.key) {
      case 'Escape':
        setShowTooltip(false);
        return;
      case 'ArrowLeft':
      case 'ArrowDown':
        onSelectPeriod(Math.max(0, selectedIndex - 1));
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        onSelectPeriod(Math.min(last, selectedIndex + 1));
        break;
      case 'Home':
        onSelectPeriod(0);
        break;
      case 'End':
        onSelectPeriod(last);
        break;
      default:
        return;
    }
    setShowTooltip(true);
    event.preventDefault();
  }

  return (
    <TrendPanel className="panel" aria-labelledby="trend-title">
      <div className="section-head">
        <h2 id="trend-title">{interactive ? 'Продажи по неделям' : 'Динамика'}</h2>
        {hasHistory && !interactive ? (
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
        ) : null}
      </div>
      {hasHistory ? (
        <>
          {comparison && (
            <div className="chart-legend">
              <span>Выбранный период</span>
              <span>Предыдущий</span>
            </div>
          )}
          <div className="chart-canvas">
            <canvas
              ref={canvasRef}
              role={selected ? 'slider' : 'img'}
              tabIndex={selected ? 0 : undefined}
              aria-valuemin={selected ? 1 : undefined}
              aria-valuemax={selected ? periods.length : undefined}
              aria-valuenow={selectedIndex === undefined ? undefined : selectedIndex + 1}
              aria-valuetext={
                selected &&
                `${formatDateRange(selected.start, selected.end)}, ${formatRub(selected.totals.sales)}`
              }
              onPointerDown={onSelectPeriod && selectAtPointer}
              onPointerMove={onSelectPeriod && selectAtPointer}
              onPointerUp={onSelectPeriod && selectAtPointer}
              onPointerLeave={
                onSelectPeriod &&
                ((event) => {
                  if (event.pointerType !== 'touch') setShowTooltip(false);
                })
              }
              onPointerCancel={
                onSelectPeriod &&
                (() => {
                  touchStart.current = null;
                  setShowTooltip(false);
                })
              }
              onBlur={onSelectPeriod && (() => setShowTooltip(false))}
              onKeyDown={onSelectPeriod && selectByKey}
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
                {(comparison ? [...periods, ...comparison] : periods).map(
                  ({ key, start, end, totals }) => (
                    <tr key={key}>
                      <td>{formatDateRange(start, end)}</td>
                      <td>{formatRubExact(totals.sales)}</td>
                      <td>{formatRubExact(totals.payout)}</td>
                      <td>{totals.rate === null ? '—' : formatPercent(totals.rate)}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="chart-empty" role="status">
          <ChartLineUp size={28} />
          <p>{periods.length ? 'Для сравнения нужны два периода' : 'Нет данных'}</p>
          {onShowHistory ? (
            <Button variant="secondary" onClick={onShowHistory}>
              Показать всю историю
            </Button>
          ) : (
            periods.length > 0 && <span>Загрузите отчёт за другой период</span>
          )}
        </div>
      )}
    </TrendPanel>
  );
}
