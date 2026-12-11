import React, { useLayoutEffect, useRef } from 'react';
import { Tooltip } from '@base-ui/react/tooltip';
import styled from '@emotion/styled';

const Rail = styled.nav`
  position: absolute;
  right: 10px;
  inset-block: 0;
  margin-block: auto;
  height: fit-content;
  max-height: 70%;
  overflow-y: auto;
  scrollbar-width: none;
  @media (max-width: 767px), (pointer: coarse) {
    display: none;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    width: 36px;
    height: 12px;
    padding: 0 6px;
    border: 0;
    background: transparent;
    cursor: pointer;
  }
  button::after {
    content: '';
    width: 9px;
    height: 2px;
    background: var(--muted);
    opacity: 0.32;
    transition:
      width 120ms ease,
      opacity 120ms ease;
  }
  button[aria-current='true']::after {
    width: 17px;
    opacity: 1;
  }
  button:is(:hover, :focus-visible, [data-popup-open])::after {
    width: 24px;
    background: var(--text);
    opacity: 1;
  }
  button:focus-visible {
    outline: 1px solid var(--muted);
    outline-offset: -1px;
  }
  @media (prefers-reduced-motion: reduce) {
    button::after {
      transition: none;
    }
  }
`;

const Preview = styled(Tooltip.Popup)`
  width: min(320px, 60vw);
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
  strong,
  span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  strong {
    font-weight: 500;
    -webkit-line-clamp: 2;
  }
  span {
    color: var(--muted);
    margin-top: 4px;
    -webkit-line-clamp: 3;
  }
`;

type TurnRailProps = {
  turns: { id: number; question: string; answer: string }[];
  active: number;
  onSelect: (id: number) => void;
};

export function TurnRail({ turns, active, onSelect }: TurnRailProps) {
  const rail = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const list = rail.current;
    const marker = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !marker || list.matches(':hover, :focus-within')) return;
    if (
      marker.offsetTop < list.scrollTop ||
      marker.offsetTop + marker.offsetHeight > list.scrollTop + list.clientHeight
    ) {
      list.scrollTop = marker.offsetTop - list.clientHeight / 2;
    }
  }, [active]);

  return (
    <Rail ref={rail} aria-label="Перейти к вопросу">
      <Tooltip.Provider delay={80}>
        {turns.map((turn, index) => (
          <Tooltip.Root key={turn.id}>
            <Tooltip.Trigger
              aria-label={`${index + 1}. ${turn.question}`}
              aria-current={index === active ? 'true' : undefined}
              aria-controls={`turn-${turn.id}`}
              onClick={() => onSelect(turn.id)}
            />
            <Tooltip.Portal>
              <Tooltip.Positioner side="left" sideOffset={6} style={{ zIndex: 100 }}>
                <Preview>
                  <strong>{turn.question}</strong>
                  <span>{turn.answer}</span>
                </Preview>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        ))}
      </Tooltip.Provider>
    </Rail>
  );
}
