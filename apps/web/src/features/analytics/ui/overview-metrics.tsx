import { isFeatureEnabled } from '@/shared/config';
import { formatMargin, formatRubExact } from '@/shared/lib/format';
import React, { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Card, ChartCard } from '@/shared/ui';
import type { Overview, Period } from '../api/use-analytics';
import { metrics, type Metric } from '../model/overview';

const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });

export function OverviewMetrics({
  current,
  coverage,
  period,
}: {
  current: Overview['current'];
  coverage: Overview['costCoverage'];
  period: Period;
}) {
  const [day, setDay] = useState<number | null>(null);
  const { totals, trend } = current;
  const charts = useMemo(() => {
    const keys: Metric[] = coverage
      ? ['sales', 'withheld', 'payout']
      : ['sales', 'payout', totals.orders === null ? 'returns' : 'orders', 'withheld'];
    if (coverage && totals.profit !== null) keys.push('profit');
    return keys.map((key) => {
      const orders = key === 'orders';
      const divisor = orders ? 1 : 100;
      return {
        title: key === 'profit' && totals.tax !== undefined ? 'Чистая прибыль' : metrics[key],
        type:
          key === 'sales' || key === 'payout' || key === 'profit'
            ? ('line' as const)
            : ('bar' as const),
        unit: orders ? 'шт.' : '₽',
        value: (totals[key] ?? 0) / divisor,
        points: trend.map(({ start, totals: daily }) => ({
          label: shortDate.format(new Date(start + 'T00:00:00')),
          value: (daily[key] ?? 0) / divisor,
        })),
      };
    });
  }, [totals, trend, coverage]);
  const selected = day === null ? totals : trend[day]?.totals;
  return (
    <div>
      <div className="tiles">
        {charts.map((chart) => (
          <ChartCard key={chart.title} {...chart} selected={day} onSelect={setDay} />
        ))}
        {coverage && totals.profit === null && (
          <Card className="profit-prompt" aria-label="Прибыль">
            <h2>Прибыль</h2>
            {coverage.filled < coverage.total && (
              <>
                <p>
                  Себестоимость
                  <br />
                  <strong>
                    {coverage.filled} из {coverage.total}
                  </strong>
                </p>
                {isFeatureEnabled('products') && (
                  <Link
                    aria-label="Заполнить себестоимость"
                    to="/products"
                    search={{ period, filter: 'missing' }}
                  >
                    Заполнить →
                  </Link>
                )}
              </>
            )}
            {coverage.missingArticle && (
              <p>
                В отчёте WB есть продажи или возвраты без артикула. Рассчитать прибыль пока нельзя.
              </p>
            )}
          </Card>
        )}
      </div>
      {totals.tax !== undefined ? (
        <p className="caption profit-note">
          Чистая прибыль {selected?.profit == null ? '—' : formatRubExact(selected.profit)} · Маржа{' '}
          {formatMargin(selected?.margin)}
        </p>
      ) : (
        coverage && <p className="caption profit-note">Прибыль до налогов и прочих расходов.</p>
      )}
      {totals.unclassifiedCount > 0 && (
        <p className="caption">Нераспознанные начисления не включены в выплату.</p>
      )}
    </div>
  );
}
