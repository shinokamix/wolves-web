import React from 'react';
import styled from '@emotion/styled';
import { OverviewDashboard, useReportsQuery } from '@/features/reports';
import { ShopSettingsForm, useShopQuery } from '@/features/shop';
import { Button } from '@/shared/ui';

const Dashboard = styled.div`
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

export default function OverviewPage() {
  const shopQuery = useShopQuery(true);
  const reportsQuery = useReportsQuery(Boolean(shopQuery.data));

  const shop = shopQuery.data ?? null;

  return (
    <Dashboard>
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
      ) : !shop ? (
        <ShopSettingsForm
          shop={null}
          title="Настройте магазин Wildberries"
          description="Укажите название магазина, затем подключите Wildberries или загрузите XLSX."
          submitLabel="Продолжить"
        />
      ) : reportsQuery.isPending ? (
        <p className="sub">Загружаем отчёты…</p>
      ) : reportsQuery.isError ? (
        <div className="error-box" role="alert">
          <span>{reportsQuery.error.message}</span>
          <Button
            variant="secondary"
            onClick={() => {
              void reportsQuery.refetch();
            }}
          >
            Повторить
          </Button>
        </div>
      ) : (
        <OverviewDashboard
          reports={reportsQuery.data}
          shopId={shop.id}
          connection={
            !shop.wbTokenExpiresAt
              ? 'missing'
              : shop.wbTokenRejected || Date.parse(shop.wbTokenExpiresAt) <= Date.now()
                ? 'invalid'
                : 'connected'
          }
        />
      )}
    </Dashboard>
  );
}
