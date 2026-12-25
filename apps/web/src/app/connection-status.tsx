import React from 'react';
import { useOnline } from '@/shared/lib/use-online';
import styled from '@emotion/styled';
import { WifiSlash } from '@phosphor-icons/react';

const Notice = styled.div`
  position: fixed;
  z-index: 200;
  top: max(12px, env(safe-area-inset-top));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  white-space: nowrap;
  pointer-events: none;
`;

export function ConnectionStatus() {
  const online = useOnline();
  return !online ? (
    <Notice role="status">
      <WifiSlash aria-hidden size={16} />
      Нет подключения к интернету
    </Notice>
  ) : null;
}
