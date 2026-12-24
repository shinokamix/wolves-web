import React, { useState } from 'react';
import { TShirt } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { useOverview, type Period } from '../api/use-analytics';
import { OverviewMetrics } from './overview-metrics';
import { OverviewExpenses } from './overview-expenses';
import { Dashboard } from './overview-dashboard.styles';

const periods = ['7d', '30d', '90d', '180d'] as const satisfies readonly Period[];

export function OverviewDashboard({ shopId }: { shopId: string }) {
  const [period, setPeriod] = useState<Period>('7d');
  const query = useOverview(shopId, period);
  const current = query.data?.current;
  return (
    <Dashboard>
      <header className="toolbar">
        <div className="title">
          <h1>Обзор</h1>
          {current && (
            <span className="caption">{formatDateRange(current.start, current.end)}</span>
          )}
        </div>
        <div className="periods" role="group" aria-label="Период обзора">
          {periods.map((option) => (
            <Button
              key={option}
              variant="ghost"
              aria-pressed={period === option}
              onClick={() => setPeriod(option)}
            >
              {parseInt(option, 10)} дней
            </Button>
          ))}
        </div>
      </header>
      {query.isPending ? (
        <p className="caption" role="status">
          Получаем показатели…
        </p>
      ) : query.isError ? (
        <div className="error-box" role="alert">
          {query.error.message}
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      ) : !query.data.hasData ? (
        <p className="caption">За этот период нет операций.</p>
      ) : (
        <>
          <OverviewMetrics key={period} current={query.data.current} />
          <div className="breakdown">
            <section aria-labelledby="products-title">
              <div className="section-head">
                <h2 id="products-title">Топ товаров</h2>
                <span className="caption">Продажи</span>
              </div>
              {query.data.topProducts.length ? (
                <ol>
                  {query.data.topProducts.map(({ article, sales }) => (
                    <li key={article}>
                      <TShirt size={28} weight="duotone" aria-hidden />
                      <span title={article}>{article}</span>
                      <span title={formatRubExact(sales)}>{formatRub(sales)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="caption">Нет продаж с указанным артикулом.</p>
              )}
            </section>
            <OverviewExpenses
              key={period}
              shopId={shopId}
              period={period}
              breakdown={query.data.expenses}
              totals={query.data.current.totals}
            />
          </div>
        </>
      )}
    </Dashboard>
  );
}
