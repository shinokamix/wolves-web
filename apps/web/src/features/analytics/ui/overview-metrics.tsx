import React, { useState } from 'react';
import { X } from '@phosphor-icons/react';
import { Button, Card } from '@/shared/ui';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import type { Overview } from '../api/use-analytics';
import { metrics, type Metric, type ReportTotals } from '../model/overview';
import { OverviewTrend } from './overview-trend';

function amount(totals: ReportTotals, metric: Metric, exact = false) {
  const value = totals[metric];
  if (value === null) return '—';
  if (metric === 'orders') return `${value.toLocaleString('ru-RU')} шт.`;
  return exact ? formatRubExact(value) : formatRub(value);
}

const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });

export function OverviewMetrics({ current }: { current: Overview['current'] }) {
  const [day, setDay] = useState<number | null>(null);
  const { totals, trend } = current;
  const active = day === null ? undefined : trend[day];
  const keys: Metric[] = [
    'sales',
    'payout',
    totals.orders === null ? 'returns' : 'orders',
    'withheld',
  ];

  return (
    <div className="metrics">
      <div className="tiles">
        {keys.map((key) => (
          <Card className="tile" key={key} aria-label={metrics[key]}>
            <h2 className="label">{metrics[key]}</h2>
            <strong title={amount(active?.totals ?? totals, key, true)}>
              {amount(active?.totals ?? totals, key)}
            </strong>
            <OverviewTrend metric={key} trend={trend} day={day} onDay={setDay} />
            <footer>
              <span>{shortDate.format(new Date(current.start + 'T00:00:00'))}</span>
              {active && <b>{shortDate.format(new Date(active.start + 'T00:00:00'))}</b>}
              <span>{shortDate.format(new Date(current.end + 'T00:00:00'))}</span>
            </footer>
          </Card>
        ))}
      </div>
      {active && (
        <div className="readout caption">
          {formatDateRange(active.start, active.end)} · показатели за день
          <Button variant="ghost" aria-label="Сбросить выбор дня" onClick={() => setDay(null)}>
            <X size={14} />
          </Button>
        </div>
      )}
      {totals.unclassifiedCount > 0 && (
        <p className="caption">Нераспознанные начисления не включены в выплату.</p>
      )}
    </div>
  );
}
