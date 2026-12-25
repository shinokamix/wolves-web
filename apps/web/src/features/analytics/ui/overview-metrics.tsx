import React, { useMemo, useState } from 'react';
import { ChartCard } from '@/shared/ui';
import type { Overview } from '../api/use-analytics';
import { metrics, type Metric } from '../model/overview';

const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });

export function OverviewMetrics({ current }: { current: Overview['current'] }) {
  const [day, setDay] = useState<number | null>(null);
  const { totals, trend } = current;
  const charts = useMemo(() => {
    const keys: Metric[] = [
      'sales',
      'payout',
      totals.orders === null ? 'returns' : 'orders',
      'withheld',
    ];
    return keys.map((key) => {
      const orders = key === 'orders';
      const divisor = orders ? 1 : 100;
      return {
        title: metrics[key],
        type: key === 'sales' || key === 'payout' ? ('line' as const) : ('bar' as const),
        unit: orders ? 'шт.' : '₽',
        value: (totals[key] ?? 0) / divisor,
        points: trend.map(({ start, totals: daily }) => ({
          label: shortDate.format(new Date(start + 'T00:00:00')),
          value: (daily[key] ?? 0) / divisor,
        })),
      };
    });
  }, [totals, trend]);
  return (
    <div>
      <div className="tiles">
        {charts.map((chart) => (
          <ChartCard key={chart.title} {...chart} selected={day} onSelect={setDay} />
        ))}
      </div>
      {totals.unclassifiedCount > 0 && (
        <p className="caption">Нераспознанные начисления не включены в выплату.</p>
      )}
    </div>
  );
}
