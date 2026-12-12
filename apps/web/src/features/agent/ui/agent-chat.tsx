import React, { useLayoutEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { ArrowDown, Sparkle } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { formatRubExact } from '@/shared/lib/format';
import { useAgent } from '../api/use-agent';
import { PromptInput } from './prompt-input';
import { TurnRail } from './turn-rail';

const Chat = styled.section`
  height: 100%;
  padding-bottom: max(16px, env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  font-size: 15px;
  line-height: 1.55;
  overflow-wrap: anywhere;
  .history {
    position: relative;
    flex: 1;
    min-height: 0;
  }
  .thread {
    position: relative;
    height: 100%;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
  }
  .messages {
    width: min(720px, 100% - 96px);
    margin: auto;
    padding: 20px 0 8px;
    @media (max-width: 767px) {
      width: calc(100% - 32px);
    }
  }
  .latest {
    position: absolute;
    inset: auto 0 6px;
    margin: auto;
    width: 32px;
    height: 32px;
    padding: 0;
  }
  &[data-empty='true'] {
    justify-content: center;
  }
  .welcome {
    margin-bottom: 24px;
    overflow-y: auto;
    text-align: center;
  }
  details {
    margin-top: 12px;
    font-size: 13px;
    color: var(--muted);
  }
  summary {
    cursor: pointer;
    font-weight: 500;
  }
  .brief {
    width: min(720px, 100% - 32px);
    margin: 12px auto;
    padding: 10px 14px;
    background: var(--subtle);
    border-radius: var(--radius);
    text-align: left;
    max-height: 32%;
    overflow-y: auto;
    color: var(--text);
  }
  .brief p {
    margin-top: 6px;
    font-variant-numeric: tabular-nums;
  }
  .suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 14px;
  }
  .welcome .suggestions {
    justify-content: center;
  }
  .suggestions button {
    height: auto;
    padding: 8px 12px;
    white-space: normal;
    line-height: 1.4;
  }
  h1 {
    font-size: clamp(23px, 4vw, 30px);
    letter-spacing: -0.03em;
    margin: 12px 0 4px;
  }
  p {
    margin: 0;
    white-space: pre-wrap;
  }
  > p {
    width: min(720px, 100% - 32px);
    margin: 8px auto 0;
  }
  .muted {
    color: var(--muted);
    font-size: 13px;
  }
  .question {
    width: fit-content;
    max-width: 88%;
    margin: 12px 0 24px auto;
    padding: 10px 16px;
    background: var(--subtle);
    border-radius: 9px;
  }
  article,
  .pending {
    display: flow-root;
    padding-bottom: 24px;
  }
  strong {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 8px;
    font-size: 14px;
  }
  .chart {
    margin-top: 14px;
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px;
    font-size: 13px;
  }
  .row span {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .bar {
    height: 4px;
    margin: 6px 0 12px;
    background: var(--subtle);
  }
  .bar:last-child {
    margin-bottom: 0;
  }
  .bar div {
    height: 100%;
    background: var(--muted);
  }
  .bar[data-signed='true'] {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .bar[data-signed='true'] div {
    grid-column: 2;
  }
  .bar[data-signed='true'] div[data-negative='true'] {
    grid-column: 1;
    justify-self: end;
  }
  [role='alert'] {
    color: var(--danger);
    font-size: 14px;
  }
`;

export function AgentChat({ shopId }: { shopId: string }) {
  const { chat, ask } = useAgent(shopId);
  const thread = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [atBottom, setAtBottom] = useState(true);
  const [activeTurn, setActiveTurn] = useState(0);
  const turns = chat.data?.turns;
  useLayoutEffect(() => {
    const viewport = thread.current;
    if (!viewport) return undefined;
    const articles = Array.from(viewport.querySelectorAll('article'));
    const update = () => {
      const remaining = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
      pinned.current = remaining < 24;
      setAtBottom(pinned.current);
      const next = articles.findIndex((article) => article.offsetTop > viewport.scrollTop + 36);
      setActiveTurn(pinned.current || next === -1 ? articles.length - 1 : Math.max(0, next - 1));
    };
    const resize = () => {
      if (pinned.current) viewport.scrollTop = viewport.scrollHeight;
      update();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    viewport.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', update);
    };
  }, [turns, ask.isPending]);
  if (chat.isPending) return <p>Загружаем диалог…</p>;
  if (chat.isError)
    return <Button onClick={() => void chat.refetch()}>Повторить загрузку диалога</Button>;
  const empty = !turns?.length && !ask.isPending;
  const { brief, aiEnabled } = chat.data;
  const summary = brief && (
    <details className="brief" open={empty}>
      <summary>Сводка · {brief.label}</summary>
      <p>{brief.text}</p>
    </details>
  );
  const suggestions = (questions: string[]) =>
    aiEnabled &&
    !ask.isPending && (
      <div className="suggestions">
        {questions.map((question) => (
          <Button
            key={question}
            variant="secondary"
            onClick={() => {
              pinned.current = true;
              ask.mutate(question);
            }}
          >
            {question}
          </Button>
        ))}
      </div>
    );
  return (
    <Chat aria-label="AI-аналитик" data-slot="agent-chat" data-empty={empty}>
      {!empty && summary}
      {empty ? (
        <div className="welcome">
          <Sparkle size={32} weight="duotone" />
          <h1>Что разберём сегодня?</h1>
          {summary}
          {suggestions([
            'Что проверить в последнем отчёте?',
            'Разбери расходы по статьям',
            'Покажи продажи по артикулам',
          ])}
        </div>
      ) : (
        <div className="history">
          <div className="thread" role="log" aria-label="История диалога" tabIndex={0} ref={thread}>
            <div className="messages">
              {turns?.map((turn) => {
                const max = Math.max(1, ...turn.rows.map((row) => Math.abs(row.kopecks)));
                const signed = turn.rows.some((row) => row.kopecks < 0);
                return (
                  <article key={turn.id} id={`turn-${turn.id}`}>
                    <p className="question">{turn.question}</p>
                    <strong>
                      <Sparkle size={16} />
                      Wolves
                    </strong>
                    <p>{turn.answer}</p>
                    {turn.rows.length > 0 && (
                      <div className="chart">
                        {turn.rows.map((row) => (
                          <React.Fragment key={row.label}>
                            <div className="row">
                              {row.label}
                              <span>{formatRubExact(row.kopecks)}</span>
                            </div>
                            <div className="bar" data-signed={signed} aria-hidden="true">
                              <div
                                data-negative={row.kopecks < 0}
                                style={{ width: `${(Math.abs(row.kopecks) / max) * 100}%` }}
                              />
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                    {!!turn.sources?.length && (
                      <details>
                        <summary>Отчёты и расчёт · {turn.sources.length}</summary>
                        <p>
                          Продажи учитывают возвраты. Выплата — продажи за вычетом расходов WB с
                          корректировками, не чистая прибыль.
                        </p>
                        {turn.sources.map((source) => (
                          <p key={source}>{source}</p>
                        ))}
                      </details>
                    )}
                    {turn === turns.at(-1) &&
                      suggestions(turn.suggestions ?? ['Что проверить в последнем отчёте?'])}
                  </article>
                );
              })}
              {ask.isPending && (
                <div className="pending">
                  <p className="question">{ask.variables}</p>
                  <p role="status">Проверяю отчёты…</p>
                </div>
              )}
            </div>
          </div>
          {turns && turns.length > 1 && (
            <TurnRail
              turns={turns}
              active={activeTurn}
              onSelect={(id) => {
                const viewport = thread.current;
                const target = viewport?.querySelector<HTMLElement>(`#turn-${id}`);
                if (viewport && target) viewport.scrollTop = target.offsetTop - 16;
              }}
            />
          )}
          {!atBottom && (
            <Button
              className="latest"
              variant="secondary"
              aria-label="К последнему сообщению"
              onClick={() => {
                const viewport = thread.current;
                if (viewport) viewport.scrollTop = viewport.scrollHeight;
              }}
            >
              <ArrowDown size={16} />
            </Button>
          )}
        </div>
      )}
      {ask.isError && <p role="alert">{ask.error.message}</p>}
      {chat.data.aiEnabled ? (
        <PromptInput
          pending={ask.isPending}
          onSend={(question, options) => {
            pinned.current = true;
            ask.mutate(question, options);
          }}
        />
      ) : (
        <p className="muted">AI-аналитик не подключён.</p>
      )}
    </Chat>
  );
}
