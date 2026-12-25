import React from 'react';
import styled from '@emotion/styled';
import { OverviewDashboard, ProductsTable } from '@/features/analytics';
import { useShopQuery, isWbConnected, WbConnection } from '@/features/shop';
import { LoadError, Skeleton } from '@/shared/ui';

const Dashboard = styled.div`
  h1 {
    margin: 0 0 24px;
    font-weight: 500;
    font-size: 32px;
    letter-spacing: -0.045em;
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
        <Skeleton role="status" aria-label="Загружаем данные магазина" style={{ height: 96 }} />
      ) : shopQuery.isError ? (
        <LoadError error={shopQuery.error} retry={() => void shopQuery.refetch()} />
      ) : (
        <WbConnection shop={shopQuery.data} />
      )}
    </Dashboard>
  );
}
