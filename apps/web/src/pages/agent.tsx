import React from 'react';
import { Link } from '@tanstack/react-router';
import { AgentChat } from '@/features/agent';
import { useReportsQuery } from '@/features/reports';
import { useShopQuery } from '@/features/shop';

export default function AgentPage() {
  const shop = useShopQuery();
  const reports = useReportsQuery(Boolean(shop.data));
  if (shop.isError || reports.isError)
    return <p role="alert">Не удалось загрузить данные магазина.</p>;
  if (shop.isPending || (shop.data && reports.isPending)) return <p>Загружаем данные…</p>;
  if (!shop.data || !reports.data?.length)
    return (
      <p>
        Чтобы начать диалог,{' '}
        <Link to="/overview">{shop.data ? 'загрузите отчёт Wildberries' : 'создайте магазин'}</Link>
        .
      </p>
    );
  return <AgentChat shopId={shop.data.id} />;
}
