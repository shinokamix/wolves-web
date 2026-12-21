import React, { useRef } from 'react';
import styled from '@emotion/styled';
import { Link } from '@tanstack/react-router';
import { ArrowRight } from '@phosphor-icons/react';
import { AgentChat } from '@/features/agent';
import { ReportUploadCard, useReportsQuery } from '@/features/reports';
import { ShopSettingsForm, useShopQuery } from '@/features/shop';
import { Button } from '@/shared/ui';
import { formatDateRange } from '@/shared/lib/format';

const Setup = styled.section`
  width: min(100%, 480px);
  margin: auto;
  padding-block: 36px;
  > small {
    display: block;
    margin-bottom: 12px;
    color: var(--muted);
    font-size: 13px;
  }
  h1 {
    margin: 0 0 12px;
    font-size: clamp(28px, 4vw, 36px);
    line-height: 1.15;
    font-weight: 500;
    letter-spacing: -0.045em;
  }
  > p {
    margin: 0 0 24px;
    color: var(--muted);
  }
  > a {
    margin-top: 16px;
  }
`;

export default function AgentPage() {
  const shop = useShopQuery();
  const reports = useReportsQuery(Boolean(shop.data));
  const fileInputRef = useRef<HTMLInputElement>(null);
  if (shop.isError || reports.isError)
    return (
      <Setup>
        <p role="alert">Не удалось загрузить данные магазина.</p>
        <Button variant="secondary" onClick={() => void (shop.isError ? shop : reports).refetch()}>
          Повторить
        </Button>
      </Setup>
    );
  if (shop.isPending || (shop.data && reports.isPending))
    return (
      <Setup>
        <p role="status">Загружаем данные…</p>
      </Setup>
    );
  if (!shop.data)
    return (
      <Setup>
        <small>Шаг 1 из 2</small>
        <ShopSettingsForm
          shop={null}
          title="Как называется магазин?"
          description="Укажите название для рабочего пространства. На следующем шаге добавим отчёт Wildberries."
          submitLabel="Продолжить"
        />
      </Setup>
    );
  const latest = reports.data?.[0];
  if (!latest)
    return (
      <Setup>
        <small>Шаг 2 из 2</small>
        <h1>Добавьте первый отчёт</h1>
        <p>По нему аналитик сможет ответить на вопросы о продажах, удержаниях и выплатах.</p>
        <ReportUploadCard compact={false} fileInputRef={fileInputRef} marketplace="wb" />
        <Button
          nativeButton={false}
          variant="ghost"
          render={<Link to={shop.data.wbTokenExpiresAt ? '/overview' : '/settings'} />}
        >
          {shop.data.wbTokenExpiresAt ? 'Синхронизировать отчёты' : 'Подключить Wildberries'}{' '}
          <ArrowRight size={16} />
        </Button>
      </Setup>
    );
  return (
    <AgentChat
      shopId={shop.data.id}
      latestPeriod={formatDateRange(latest.periodStart, latest.periodEnd)}
    />
  );
}
