import React, { useLayoutEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { ArrowUp } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';

const Composer = styled.form`
  margin: 12px auto 0;
  width: min(680px, 100% - 40px);
  flex: none;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 8px 8px 8px 16px;
  background: color-mix(in srgb, var(--text) 6%, var(--bg));
  border: 1px solid var(--input);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-control);
  &:focus-within {
    border-color: var(--ring);
    box-shadow: var(--shadow-focus);
    outline: 2px solid transparent;
  }
  textarea {
    flex: 1;
    min-width: 0;
    max-height: min(144px, 30dvh);
    padding: 5px 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text);
    font: inherit;
    line-height: 22px;
    resize: none;
    @media (max-width: 767px) {
      font-size: 16px;
    }
  }
  textarea::placeholder {
    color: var(--muted);
  }
  button {
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
  }
`;

type PromptInputProps = {
  pending: boolean;
  onSend: (question: string, options: { onError: () => void }) => void;
};

export function PromptInput({ pending, onSend }: PromptInputProps) {
  const [draft, setDraft] = useState('');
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
        onSend(draft.trim(), { onError: () => setDraft(draft) });
        setDraft('');
        input.current?.focus();
      }}
    >
      <textarea
        ref={input}
        name="message"
        rows={1}
        maxLength={800}
        aria-label="Вопрос аналитику"
        placeholder="Задайте вопрос…"
        value={draft}
        readOnly={pending}
        onChange={(event) => setDraft(event.target.value)}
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
      <Button type="submit" aria-label="Отправить" disabled={disabled}>
        <ArrowUp size={17} weight="bold" />
      </Button>
    </Composer>
  );
}
