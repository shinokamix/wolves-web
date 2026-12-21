import React, { useLayoutEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { Link } from '@tanstack/react-router';
import { ArrowDown } from '@phosphor-icons/react';
import { BrandMark, Button, Card } from '@/shared/ui';
import { formatRubExact } from '@/shared/lib/format';
import { useAgent } from '../api/use-agent';
import { PromptInput } from './prompt-input';
import { TurnRail } from './turn-rail';

const Chat = styled.section`
  flex: 1;
  min-height: 0;
  height: 100%;
  padding-bottom: max(24px, env(safe-area-inset-bottom));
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
    width: min(680px, 100% - 96px);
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
    overflow: auto;
    padding-block: 36px max(76px, 10dvh);
  }
  .welcome {
    width: min(680px, 100% - 40px);
    margin: auto auto 20px;
    flex: none;
  }
  .welcome h1 {
    font-size: clamp(28px, 3.8vw, 40px);
    font-weight: 500;
    letter-spacing: -0.05em;
    line-height: 1.15;
    margin: 0;
  }
  .welcome a {
    display: inline-block;
    margin-top: 10px;
    font-size: 13px;
    color: var(--muted);
    text-decoration: none;
    @media (hover: hover) {
      &:hover {
        color: var(--text);
      }
    }
  }
  .suggestions {
    width: min(680px, 100% - 40px);
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 14px auto auto;
  }
  .suggestions button {
    font-size: 13px;
    font-weight: 400;
    white-space: normal;
    text-align: left;
    height: auto;
    padding: 8px 10px;
    line-height: 1.4;
  }
  .muted a {
    color: var(--text);
    text-underline-offset: 3px;
  }
  &[data-empty='true'] > .muted {
    margin-bottom: auto;
  }
  p {
    margin: 0;
    white-space: pre-wrap;
  }
  > p {
    width: min(680px, 100% - 40px);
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
    border-radius: var(--radius-panel);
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
    font-size: 19px;
  }
  .chart {
    margin-top: 14px;
    padding: 16px;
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

const suggestions = ['Динамика продаж за неделю', 'Расходы по статьям', 'Топ товаров по выручке'];

export function AgentChat({ shopId, latestPeriod }: { shopId: string; latestPeriod: string }) {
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
  return (
    <Chat aria-label="AI-аналитик" data-slot="agent-chat" data-empty={empty}>
      {empty ? (
        <div className="welcome">
          <h1>{chat.data.aiEnabled ? 'Что разберём сегодня?' : 'Данные магазина'}</h1>
          <Link to="/overview">Последний отчёт WB · {latestPeriod}</Link>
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
                      <BrandMark />
                    </strong>
                    <p>{turn.answer}</p>
                    {turn.rows.length > 0 && (
                      <Card className="chart" aria-label="Разбивка по суммам">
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
                      </Card>
                    )}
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
        <p className="muted">
          Аналитик не подключён. <Link to="/overview">Открыть обзор</Link>
        </p>
      )}
      {empty && chat.data.aiEnabled && (
        <div className="suggestions">
          {suggestions.map((question) => (
            <Button key={question} variant="ghost" onClick={() => ask.mutate(question)}>
              {question}
            </Button>
          ))}
        </div>
      )}
    </Chat>
  );
}
