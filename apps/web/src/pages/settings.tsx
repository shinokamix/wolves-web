import React from 'react';
import styled from '@emotion/styled';
import { ShopSettingsForm, useShopQuery } from '@/features/shop';
import { Button } from '@/shared/ui';
import { WorkspaceShell } from './workspace-shell';

const Layout = styled.div`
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

function SettingsContent() {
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
        <ShopSettingsForm shop={shopQuery.data ?? null} />
      )}
    </Layout>
  );
}

export default function SettingsPage() {
  return (
    <WorkspaceShell activeSection="settings">
      <SettingsContent />
    </WorkspaceShell>
  );
}
