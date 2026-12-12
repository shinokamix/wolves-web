import React from 'react';
import styled from '@emotion/styled';
import { MarketplaceSettings } from '@/features/reports';
import { ShopSettingsForm, useShopQuery, WbConnection } from '@/features/shop';
import { Button } from '@/shared/ui';

const Layout = styled.div`
  display: grid;
  gap: 16px;
  .sub {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }

  .error-box {
    max-width: 520px;
    padding: 14px 16px;
    background: var(--danger-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--danger);
    font-size: 13px;
  }
`;

export default function SettingsPage() {
  const shopQuery = useShopQuery(true);

  return (
    <Layout>
      {shopQuery.isPending ? (
        <p className="sub">Загружаем настройки…</p>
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
        <>
          <ShopSettingsForm shop={shopQuery.data ?? null} />
          {shopQuery.data && (
            <>
              <WbConnection shop={shopQuery.data} />
              <MarketplaceSettings />
            </>
          )}
        </>
      )}
    </Layout>
  );
}
