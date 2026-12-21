import React from 'react';
import styled from '@emotion/styled';
import { MarketplaceSettings } from '@/features/reports';
import { ShopSettingsForm, useShopQuery, WbConnection } from '@/features/shop';
import { Button } from '@/shared/ui';

const Layout = styled.div`
  width: min(100%, 680px);
  margin-inline: auto;
  h1 {
    font-size: clamp(26px, 4vw, 32px);
    font-weight: 500;
    letter-spacing: -0.045em;
    margin: 0 0 28px;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.025em;
  }
  > section {
    border-top: 1px solid var(--border);
    padding: 28px 0;
  }
  > section form {
    max-width: 460px;
  }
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
      <h1>Настройки</h1>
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
