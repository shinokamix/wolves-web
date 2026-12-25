import React from 'react';
import styled from '@emotion/styled';
import { AgentChat, ChatSkeleton } from '@/features/agent';
import { useShopQuery, isWbConnected, WbConnection } from '@/features/shop';
import { SessionExpired } from '@/shared/lib/request-error';
import { LoadError } from '@/shared/ui';

const Setup = styled.section`
  width: min(100%, 480px);
  margin: auto;
  padding-block: 36px;
`;

export default function AgentPage() {
  const shop = useShopQuery();

  if (shop.isPending) return <ChatSkeleton />;
  if (shop.isError && (!shop.data || shop.error instanceof SessionExpired))
    return (
      <Setup>
        <LoadError error={shop.error} retry={() => void shop.refetch()} />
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
