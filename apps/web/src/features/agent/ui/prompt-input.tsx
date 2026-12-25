import React, { useLayoutEffect, useRef } from 'react';
import styled from '@emotion/styled';
import { ArrowUp, Stop } from '@phosphor-icons/react';
import { useOnline } from '@/shared/lib/use-online';
import { Button, subtleGlassSurface } from '@/shared/ui';

const Composer = styled.form`
  ${subtleGlassSurface}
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
  onStop?: () => void;
  draft: string;
  onChange: (value: string) => void;
  onSend: (question: string) => void;
};

export function PromptInput({ pending, onStop, draft, onChange, onSend }: PromptInputProps) {
  const input = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  const online = useOnline();
  const disabled = !online || pending || !draft.trim();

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
        placeholder={online ? 'Спросите что угодно…' : 'Напишите вопрос, пока нет сети…'}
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
      {pending ? (
        <Button
          key="stop"
          type="button"
          aria-label="Остановить ответ"
          onClick={onStop}
          disabled={!onStop}
        >
          <Stop size={15} weight="fill" />
        </Button>
      ) : (
        <Button
          type="submit"
          aria-label={online ? 'Отправить' : 'Для отправки нужен интернет'}
          disabled={disabled}
        >
          <ArrowUp size={16} weight="bold" />
        </Button>
      )}
    </Composer>
  );
}
