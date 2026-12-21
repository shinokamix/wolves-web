import React, { useState } from 'react';
import styled from '@emotion/styled';
import { GearSix } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import {
  marketplaceNames,
  OverviewDashboard,
  useMarketplaces,
  useReportsQuery,
  type Marketplace,
} from '@/features/reports';
import { ShopSettingsForm, useShopQuery } from '@/features/shop';
import { Button, SelectField } from '@/shared/ui';

const Dashboard = styled.div`
  .setup {
    width: min(100%, 460px);
    margin: clamp(36px, 14vh, 144px) auto 0;
  }
  h1 {
    margin: 0 0 10px;
    font-weight: 500;
    font-size: 32px;
    letter-spacing: -0.045em;
  }
  .marketplaces h1 {
    margin: 0 auto 0 0;
  }
  .marketplaces {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 24px;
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

export default function OverviewPage() {
  const shopQuery = useShopQuery(true);
  const marketplaces = useMarketplaces(Boolean(shopQuery.data));
  const [selectedMarketplace, setSelectedMarketplace] = useState<Marketplace>('wb');
  const addedMarketplace = marketplaces.data?.find(
    (item) => item.marketplace === selectedMarketplace,
  );
  const marketplace = addedMarketplace?.marketplace ?? 'wb';
  const reportsQuery = useReportsQuery(Boolean(shopQuery.data), marketplace);
  const items = [
    { value: 'wb' as const, label: marketplaceNames.wb },
    ...(marketplaces.data ?? []).map(({ marketplace: value }) => ({
      value,
      label: marketplaceNames[value],
    })),
  ];

  const shop = shopQuery.data ?? null;

  return (
    <Dashboard>
      {shop && (
        <div className="marketplaces">
          <h1>Обзор</h1>
          {items.length > 1 ? (
            <SelectField
              label="Маркетплейс"
              value={marketplace}
              items={items}
              onValueChange={(value) => {
                const item = items.find((option) => option.value === value);
                if (item) setSelectedMarketplace(item.value);
              }}
            />
          ) : (
            <Button
              variant="secondary"
              nativeButton={false}
              render={<Link to="/settings" />}
              title="Настройки площадок"
            >
              {marketplaceNames.wb}
              <GearSix size={16} />
            </Button>
          )}
          {marketplaces.isError && (
            <p className="sub" role="alert">
              {marketplaces.error.message}
            </p>
          )}
        </div>
      )}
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
        <div className="setup">
          <ShopSettingsForm
            shop={null}
            title="Настройте магазин"
            description="Укажите название магазина, затем добавьте площадку или загрузите отчёт Wildberries."
            submitLabel="Продолжить"
          />
        </div>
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
          key={marketplace}
          reports={reportsQuery.data}
          shopId={shop.id}
          marketplace={marketplace}
          addedMarketplace={addedMarketplace}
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
