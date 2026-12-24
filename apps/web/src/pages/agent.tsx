import React from 'react';
import styled from '@emotion/styled';
import { AgentChat } from '@/features/agent';
import { useShopQuery, isWbConnected, WbConnection } from '@/features/shop';
import { Button } from '@/shared/ui';

const Setup = styled.section`
  width: min(100%, 480px);
  margin: auto;
  padding-block: 36px;
`;

export default function AgentPage() {
  const shop = useShopQuery();

  if (shop.isError)
    return (
      <Setup>
        <p role="alert">Не удалось загрузить данные магазина.</p>
        <Button variant="secondary" onClick={() => void shop.refetch()}>
          Повторить
        </Button>
      </Setup>
    );
  if (shop.isPending)
    return (
      <Setup>
        <p role="status">Загружаем данные…</p>
      </Setup>
    );
  if (!isWbConnected(shop.data))
    return (
      <Setup>
        <WbConnection shop={shop.data} />
      </Setup>
    );
  return <AgentChat key={shop.data.id} shopId={shop.data.id} />;
}
