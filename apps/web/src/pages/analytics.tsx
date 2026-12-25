import React from 'react';
import styled from '@emotion/styled';
import { OverviewDashboard, ProductsTable } from '@/features/analytics';
import { useShopQuery, isWbConnected, WbConnection } from '@/features/shop';
import { Button } from '@/shared/ui';

const Dashboard = styled.div`
  h1 {
    margin: 0 0 24px;
    font-weight: 500;
    font-size: 32px;
    letter-spacing: -0.045em;
  }
  .sub {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
  }
  .error-box {
    padding: 14px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    background: var(--danger-bg);
    color: var(--danger);
    border-radius: var(--radius);
  }
`;

export function OverviewPage() {
  return <AnalyticsPage title="Обзор" content={OverviewDashboard} />;
}

export function ProductsPage() {
  return <AnalyticsPage title="Товары" content={ProductsTable} />;
}

function AnalyticsPage({
  title,
  content: Content,
}: {
  title: string;
  content: React.ComponentType<{ shopId: string }>;
}) {
  const shopQuery = useShopQuery();
  if (shopQuery.isSuccess && isWbConnected(shopQuery.data))
    return <Content key={shopQuery.data.id} shopId={shopQuery.data.id} />;

  return (
    <Dashboard>
      <h1>{title}</h1>
      {shopQuery.isPending ? (
        <p className="sub">Загружаем данные магазина…</p>
      ) : shopQuery.isError ? (
        <div className="error-box" role="alert">
          <span>{shopQuery.error.message}</span>
          <Button
            variant="secondary"
            onClick={() => {
              void shopQuery.refetch();
            }}
          >
            Повторить
          </Button>
        </div>
      ) : (
        <WbConnection shop={shopQuery.data} />
      )}
    </Dashboard>
  );
}
