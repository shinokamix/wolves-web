import React, { useLayoutEffect, useRef } from 'react';
import styled from '@emotion/styled';
import { ArrowUp, SpinnerGap } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { chatGlass } from './chat-glass';

const Composer = styled.form`
  ${chatGlass}
  margin: 0 auto;
  width: var(--chat-width);
  flex: none;
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 7px 7px 15px;
  border-radius: var(--radius-panel);
  &:focus-within {
    border-color: color-mix(in srgb, var(--ring) 55%, transparent);
    outline: 2px solid transparent;
  }
  textarea {
    flex: 1;
    min-width: 0;
    min-height: 1lh;
    max-height: min(200px, 30dvh);
    padding: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text);
    font: inherit;
    font-size: 14px;
    line-height: 1.625;
    resize: none;
    @media (max-width: 767px) {
      font-size: 16px;
    }
  }
  textarea::placeholder {
    color: var(--muted);
  }
  > span {
    color: var(--muted);
    font-size: 12px;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    [aria-busy='true'] svg {
      animation: spin 1s linear infinite;
    }
  }
  > button {
    flex: none;
    align-self: flex-end;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    &[data-disabled] {
      background: color-mix(in srgb, var(--text) 12%, transparent);
      border-color: transparent;
      color: var(--muted);
      opacity: 1;
    }
    @media (max-width: 639px) {
      width: 36px;
      height: 36px;
    }
  }
`;

type PromptInputProps = {
  pending: boolean;
  draft: string;
  onChange: (value: string) => void;
  onSend: (question: string) => void;
};

export function PromptInput({ pending, draft, onChange, onSend }: PromptInputProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const disabled = pending || !draft.trim();

  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [draft]);

  return (
    <Composer
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || composing.current) return;
        onSend(draft);
        input.current?.focus();
      }}
    >
      <textarea
        ref={input}
        name="message"
        rows={1}
        maxLength={800}
        aria-label="Вопрос аналитику"
        placeholder="Спросите что угодно…"
        value={draft}
        readOnly={pending}
        onChange={(event) => onChange(event.target.value)}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
        }}
        onKeyDown={(event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            composing.current ||
            event.nativeEvent.isComposing
          )
            return;
          event.preventDefault();
          if (!disabled) event.currentTarget.form?.requestSubmit();
        }}
      />
      {draft.length >= 700 && <span>{draft.length}/800</span>}
      <Button
        type="submit"
        aria-label={pending ? 'Ждём ответ' : 'Отправить'}
        aria-busy={pending}
        disabled={disabled}
      >
        {pending ? <SpinnerGap size={16} /> : <ArrowUp size={16} weight="bold" />}
      </Button>
    </Composer>
  );
}
