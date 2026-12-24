import React from 'react';
import { TrendDown, TrendUp } from '@phosphor-icons/react';
import { formatRub, formatRubExact } from '@/shared/lib/format';
import { Badge, Card, Hint } from '@/shared/ui';
import { changePercent, formatPercent, type ReportTotals } from '../model/overview';

function Metric({
  label,
  value,
  previous,
  description,
  context,
  danger = false,
}: {
  label: string;
  value: number;
  previous?: number;
  description: string;
  context?: string;
  danger?: boolean;
}) {
  const change = previous === undefined ? null : changePercent(value, previous);
  return (
    <Card className="metric-card" aria-label={label}>
      <div className="metric-header">
        <div className="metric-label">
          {label}
          <Hint label={`О показателе «${label}»`}>{description}</Hint>
        </div>
        {change !== null ? (
          <Badge>
            {change < 0 && <TrendDown size={12} />}
            {change > 0 && <TrendUp size={12} />}
            {change > 0 ? '+' : ''}
            {formatPercent(change)}
          </Badge>
        ) : null}
      </div>
      <strong className={`metric-value${danger ? ' negative' : ''}`} title={formatRubExact(value)}>
        {formatRub(value)}
      </strong>
      {context ? <p className="metric-context">{context}</p> : null}
    </Card>
  );
}

export function OverviewMetrics({
  current,
  previous,
}: {
  current: ReportTotals;
  previous?: ReportTotals;
}) {
  return (
    <div className="metrics">
      <Metric
        label="Продажи"
        context="За вычетом возвратов"
        value={current.sales}
        previous={previous?.sales}
        description="Стоимость проданных товаров минус сумма возвратов по отчётам WB."
      />
      <Metric
        label="К выплате"
        context={
          current.unclassifiedCount
            ? 'Без нераспознанных сумм'
            : current.rate === null
              ? undefined
              : `${formatPercent(100 - current.rate)} от продаж`
        }
        value={current.payout}
        previous={previous?.payout}
        description="Начисления WB за вычетом удержаний. Себестоимость и налоги не учтены."
        danger={current.payout < 0}
      />
      <Metric
        label="Удержания WB"
        context={current.rate === null ? undefined : `${formatPercent(current.rate)} от продаж`}
        value={current.withheld}
        previous={previous?.withheld}
        description="Разница продаж и начислений WB. Доплаты и компенсации уменьшают удержания."
      />
    </div>
  );
}
