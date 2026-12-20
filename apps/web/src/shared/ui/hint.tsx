import React from 'react';
import styled from '@emotion/styled';
import { Tooltip } from '@base-ui/react/tooltip';
import { Info } from '@phosphor-icons/react';

const Trigger = styled(Tooltip.Trigger)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  border: 0;
  background: transparent;
  color: var(--muted);
  cursor: help;
  &:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
    border-radius: var(--radius-sm);
  }
`;
const Popup = styled(Tooltip.Popup)`
  max-width: min(280px, calc(100vw - 24px));
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface) padding-box;
  box-shadow: var(--shadow-popup);
  text-wrap: balance;
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 12px;
  line-height: 1.5;
`;

export function Hint({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Tooltip.Provider delay={200}>
      <Tooltip.Root>
        <Trigger aria-label={label} closeOnClick={false}>
          <Info size={14} />
        </Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={8} style={{ zIndex: 100 }}>
            <Popup>{children}</Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
