import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { TShirt } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { useOverview } from '../api/use-analytics';
import { OverviewMetrics } from './overview-metrics';
import { OverviewExpenses } from './overview-expenses';
import { Dashboard } from './overview-dashboard.styles';
import { AnalyticsHeader } from './analytics-header';

export function OverviewDashboard({ shopId }: { shopId: string }) {
  const { period = '7d' } = useSearch({ from: '/_workspace/overview' });
  const navigate = useNavigate();
  const query = useOverview(shopId, period);
  const current = query.data?.current;
  return (
    <Dashboard>
      <AnalyticsHeader
        title="Обзор"
        range={
          query.isPlaceholderData
            ? 'Обновляем…'
            : current && formatDateRange(current.start, current.end)
        }
        period={period}
        setPeriod={(next) =>
          void navigate({ to: '/overview', search: { period: next }, replace: true })
        }
      />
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
          <OverviewMetrics
            key={query.data.current.start}
            current={query.data.current}
            coverage={query.data.costCoverage}
            period={query.data.period}
          />
          <div className="breakdown" aria-busy={query.isPlaceholderData}>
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
              key={query.data.period}
              shopId={shopId}
              period={query.data.period}
              breakdown={query.data.expenses}
              totals={query.data.current.totals}
            />
          </div>
        </>
      )}
    </Dashboard>
  );
}
