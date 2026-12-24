import React, { useState } from 'react';
import { CalendarBlank } from '@phosphor-icons/react';
import { Button, SelectField } from '@/shared/ui';
import { formatDateRange } from '@/shared/lib/format';
import { useOverview, type Period } from '../api/use-analytics';
import { OverviewExpenses } from './overview-expenses';
import { OverviewMetrics } from './overview-metrics';
import { OverviewTrend } from './overview-trend';
import { Dashboard } from './overview-dashboard.styles';

const options = [
  { value: '7d', label: '7 дней' },
  { value: '30d', label: '30 дней' },
  { value: '90d', label: '90 дней' },
  { value: '180d', label: '180 дней' },
] satisfies { value: Period; label: string }[];

export function OverviewDashboard({ shopId, demo }: { shopId: string; demo: boolean }) {
  const [period, setPeriod] = useState<Period>('30d');
  const query = useOverview(shopId, period);
  const { current, previous } = query.data ?? {};
  return (
    <Dashboard>
      <div className="toolbar">
        <div className="caption">
          {demo && <p>Демомагазин</p>}
          {current && <span>{formatDateRange(current.start, current.end)}</span>}
          {previous && <p>Сравнение с {formatDateRange(previous.start, previous.end)}</p>}
        </div>
        <SelectField
          className="period-select"
          label="Период"
          value={period}
          onValueChange={(value) => {
            const option = options.find((item) => item.value === value);
            if (option) setPeriod(option.value);
          }}
          icon={<CalendarBlank size={15} />}
          items={options}
        />
      </div>
      {query.isPending ? (
        <p role="status">Получаем показатели…</p>
      ) : query.isError ? (
        <div className="error-box" role="alert">
          {query.error.message}
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      ) : !query.data.hasData ? (
        <p>За этот период нет операций.</p>
      ) : (
        current && (
          <>
            <OverviewMetrics current={current.totals} previous={previous?.totals} />
            <div className="charts">
              <OverviewTrend periods={current.trend} previous={previous?.trend} />
              <OverviewExpenses
                key={period}
                shopId={shopId}
                period={period}
                breakdown={query.data.expenses}
                totals={current.totals}
              />
            </div>
          </>
        )
      )}
    </Dashboard>
  );
}
