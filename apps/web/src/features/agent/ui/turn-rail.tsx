import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import styled from '@emotion/styled';
import { CaretDown, CaretUp } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';

const Rail = styled.nav`
  position: absolute;
  z-index: 2;
  left: 32px;
  top: 50%;
  transform: translateY(-50%);
  width: clamp(16px, 50% - 23rem - 32px, 40px);
  max-height: max(4rem, 100% - 14.75rem);
  @media (max-width: 767px), (pointer: coarse) {
    display: none;
  }
  .track {
    position: absolute;
    inset: -4px 0;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: pointer;
  }
  .track:focus-visible {
    outline: 2px solid var(--ring);
  }
  .step {
    position: absolute;
    left: -10px;
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: var(--radius-sm);
    opacity: 0;
    color: var(--text);
  }
  .previous {
    bottom: calc(100% + 6px);
  }
  .next {
    top: calc(100% + 6px);
  }
  .step:is(:hover, :focus-visible):not([data-disabled]) {
    opacity: 1;
  }
  .mark {
    position: absolute;
    left: 0;
    width: 24px;
    height: 2px;
    border-radius: 999px;
    pointer-events: none;
    transform-origin: left;
    background: color-mix(in srgb, var(--muted) 25%, transparent);
  }
  .mark[data-active='true'] {
    background: color-mix(in srgb, var(--muted) 60%, transparent);
  }
  .mark::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: rgb(255 255 255 / 55%);
    opacity: 0;
  }
  .mark[data-visible='true']::after {
    opacity: 1;
  }
  @media (prefers-reduced-motion: no-preference) {
    .mark {
      transition: transform 150ms;
    }
    .mark::after,
    .step {
      transition: opacity 150ms;
    }
  }
`;

const Preview = styled.div`
  pointer-events: none;
  position: absolute;
  left: 32px;
  transform: translateY(-50%);
  width: min(320px, 60vw);
  padding: 12px;
  border: 1px solid var(--input);
  border-radius: 12px;
  background: color-mix(in srgb, var(--surface) 90%, transparent);
  backdrop-filter: blur(16px);
  box-shadow: var(--shadow-popup);
  color: var(--text);
  font-size: 14px;
  line-height: 20px;
  strong {
    display: block;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  span {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    color: var(--muted);
    margin-top: 4px;
  }
`;

type TurnRailProps = {
  turns: { id: number; question: string; answer: string }[];
  atBottom: boolean;
  visible: { first: number; last: number; current: number };
  onSelect: (id: number) => void;
};

export function TurnRail({ turns, visible, atBottom, onSelect }: TurnRailProps) {
  const previewId = useId();
  const rail = useRef<HTMLElement>(null);
  const [height, setHeight] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const last = turns.length - 1;
  const current = visible.current < 0 ? last : Math.min(last, visible.current);
  const selected = Math.min(preview ?? current, last);
  useLayoutEffect(() => {
    const node = rail.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(() => setHeight(node.clientHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const item = turns[selected];
  if (!item || last < 1) return null;
  function select(index: number) {
    const turn = turns[index];
    if (turn) onSelect(turn.id);
  }

  // Keep the entire conversation in view, grouping marks when space is tight.
  const intervals = Math.min(last, Math.max(1, Math.floor(height / 5)));
  const mark = (index: number) => Math.round((index * intervals) / last);
  const clamp = (index: number) => Math.min(last, Math.max(0, index));
  function indexAt(y: number) {
    const bounds = rail.current?.getBoundingClientRect();
    return bounds?.height ? clamp(Math.round(((y - bounds.top) * last) / bounds.height)) : current;
  }

  return (
    <Rail ref={rail} aria-label="Навигация по вопросам" style={{ height: last * 8 }}>
      <Button
        className="step previous"
        variant="ghost"
        aria-label="Предыдущий вопрос"
        disabled={current === 0}
        onClick={() => select(current - 1)}
      >
        <CaretUp size={16} />
      </Button>
      <BaseButton
        className="track"
        aria-label={`Перейти к вопросу: ${item.question}`}
        aria-describedby={preview !== null ? previewId : undefined}
        aria-controls={`turn-${item.id}`}
        onMouseMove={(event) => setPreview(indexAt(event.clientY))}
        onMouseLeave={() => setPreview(null)}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) setPreview(current);
        }}
        onBlur={() => setPreview(null)}
        onKeyDown={(event) => {
          switch (event.key) {
            case 'ArrowDown':
              setPreview(clamp(selected + 1));
              break;
            case 'ArrowUp':
              setPreview(clamp(selected - 1));
              break;
            case 'Home':
              setPreview(0);
              break;
            case 'End':
              setPreview(last);
              break;
            case 'Escape':
              setPreview(null);
              break;
            default:
              return;
          }
          event.preventDefault();
        }}
        onClick={(event) => select(event.detail ? indexAt(event.clientY) : selected)}
      />
      {Array.from({ length: intervals + 1 }, (_, index) => {
        const distance = preview === null ? Infinity : Math.abs(index - mark(selected));
        const width = [24, 16, 10][distance] ?? 8;
        return (
          <span
            key={index}
            aria-hidden="true"
            className="mark"
            data-active={distance === 0}
            data-visible={
              visible.first >= 0 && index >= mark(visible.first) && index <= mark(visible.last)
            }
            style={{
              top: `${(index * 100) / intervals}%`,
              transform: `translateY(-50%) scaleX(${width / 24})`,
            }}
          />
        );
      })}
      <Button
        className="step next"
        variant="ghost"
        aria-label="Следующий вопрос"
        disabled={atBottom || current === last}
        onClick={() => select(current + 1)}
      >
        <CaretDown size={16} />
      </Button>
      {preview !== null && (
        <Preview id={previewId} role="tooltip" style={{ top: `${(selected * 100) / last}%` }}>
          <strong aria-hidden="true">{item.question}</strong>
          <span>{item.answer}</span>
        </Preview>
      )}
    </Rail>
  );
}
