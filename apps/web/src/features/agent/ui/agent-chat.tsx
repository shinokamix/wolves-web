import React, { useLayoutEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { Link } from '@tanstack/react-router';
import { CaretDown, Check, Copy } from '@phosphor-icons/react';
import { Button, Card } from '@/shared/ui';
import { formatRubExact } from '@/shared/lib/format';
import { useAgent } from '../api/use-agent';
import { chatGlass } from './chat-glass';
import { PromptInput } from './prompt-input';
import { TurnRail } from './turn-rail';

const Chat = styled.section`
  --message-surface: color-mix(in srgb, var(--text) 12%, var(--bg));
  --chat-width: min(46rem, 100% - 96px);
  @media (max-width: 767px) {
    --chat-width: calc(100% - 24px);
  }
  flex: 1;
  min-height: 0;
  height: 100%;
  --chat-bottom: max(16px, env(safe-area-inset-bottom));
  padding-bottom: var(--chat-bottom);
  display: flex;
  flex-direction: column;
  font-size: 15px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  .history {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .composer {
    position: relative;
    flex: none;
  }
  .composer > p {
    width: var(--chat-width);
    margin: 0 auto;
    padding-block: 8px;
    background: var(--bg);
  }
  .thread {
    margin-bottom: calc(-1 * var(--overlap, 0px));
    scroll-padding-bottom: var(--overlap, 0px);
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
  }
  .messages {
    width: var(--chat-width);
    margin: auto;
    padding: 24px 0 var(--overlap, 0px);
  }
  button.latest[data-variant='secondary']:not([data-disabled]) {
    ${chatGlass}
    position: absolute;
    bottom: 10px;
    align-self: center;
    height: 28px;
    gap: 5px;
    padding: 0 11px;
    border-radius: 999px;
    font-size: 12px;
    @media (hover: hover) {
      &:hover {
        border-color: var(--input);
      }
    }
    @media (pointer: coarse) {
      height: 36px;
    }
  }
  &[data-empty='true'] {
    overflow: auto;
    padding-block: 36px max(76px, 10dvh);
  }
  .welcome {
    width: var(--chat-width);
    margin: auto auto 12px;
    text-align: center;
    flex: none;
  }
  .welcome h1 {
    font-size: clamp(24px, 4vw, 30px);
    font-weight: 400;
    letter-spacing: -0.025em;
    line-height: 1.15;
    margin: 0;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 2px;
    margin: 6px 0 0 -5px;
  }
  .actions button {
    padding: 0;
    width: 28px;
    height: 28px;
    @media (pointer: coarse) {
      width: 36px;
      height: 36px;
    }
    border-radius: var(--radius-sm);
  }
  .user .actions {
    justify-content: flex-end;
    margin: 2px 4px 0 0;
  }
  .answer {
    padding: 2px 4px;
  }
  .answer > p {
    font-variant-numeric: tabular-nums;
  }
  @media (hover: hover) and (pointer: fine) {
    .user:not(:hover, :focus-within) .actions button,
    .answer:not(:hover, :focus-within) .actions button {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .actions button {
      transition: opacity var(--motion-quick);
    }
  }
  .pending [role='status'] {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-inline: 4px;
    font-size: 14px;
    color: var(--muted);
  }
  .muted a {
    color: var(--text);
    text-underline-offset: 3px;
  }
  &[data-empty='true'] > :last-child {
    margin-bottom: auto;
  }
  p {
    margin: 0;
    white-space: pre-wrap;
  }
  > p {
    width: var(--chat-width);
    margin: 8px auto 0;
  }
  .muted {
    color: var(--muted);
    font-size: 13px;
  }
  .question {
    width: fit-content;
    max-width: 80%;
    margin: 0 0 0 auto;
    padding: 12px;
    background: var(--message-surface);
    border-radius: var(--radius-panel);
  }
  article,
  .pending {
    display: flow-root;
    padding-bottom: 16px;
  }
  .user {
    margin-bottom: 8px;
  }
  .pending .question {
    margin-bottom: 24px;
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
    height: 5px;
    border-radius: 4px;
    overflow: hidden;
    margin: 6px 0 12px;
    background: var(--subtle);
  }
  .bar:last-child {
    margin-bottom: 0;
  }
  .bar div {
    border-radius: inherit;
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
    background: var(--danger);
    grid-column: 1;
    justify-self: end;
  }
  [role='alert'] {
    color: var(--danger);
    font-size: 14px;
  }
`;

function CopyMessage({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  React.useEffect(() => {
    if (status !== 'copied') return undefined;
    const timer = window.setTimeout(() => setStatus('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }
  const title = status === 'copied' ? 'Скопировано' : label;
  return (
    <>
      <Button variant="ghost" aria-label={title} title={title} onClick={() => void copy()}>
        {status === 'copied' ? <Check size={15} /> : <Copy size={15} />}
      </Button>
      {status === 'failed' && <span role="alert">Не удалось скопировать</span>}
    </>
  );
}

export function AgentChat({ shopId }: { shopId: string }) {
  const { chat, ask } = useAgent(shopId);
  const [draft, setDraft] = useState('');
  function changeDraft(value: string) {
    if (ask.isError) ask.reset();
    setDraft(value);
  }
  function send(question: string) {
    pinned.current = true;
    setDraft('');
    ask.mutate(question.trim(), { onError: () => setDraft(question) });
  }
  const thread = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [atBottom, setAtBottom] = useState(true);
  const [visible, setVisible] = useState({ first: 0, last: 0, current: 0 });
  const turns = chat.data?.turns;
  useLayoutEffect(() => {
    const viewport = thread.current;
    const history = viewport?.parentElement;
    if (!viewport || !history) return undefined;
    const articles = Array.from(viewport.querySelectorAll('article'));
    const questions = Array.from(viewport.querySelectorAll<HTMLElement>('article .question'));
    const update = () => {
      const remaining = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
      pinned.current = remaining < 24;
      setAtBottom(pinned.current);
      const top = viewport.scrollTop;
      const bottom = top + history.clientHeight;
      const first = articles.findIndex((article) => article.offsetTop + article.offsetHeight > top);
      const after = articles.findIndex((article) => article.offsetTop >= bottom);
      const last = (after < 0 ? articles.length : after) - 1;
      const question = questions.findIndex(
        (node) => node.offsetTop + node.offsetHeight > top + 25 && node.offsetTop < bottom,
      );
      const current = question < 0 ? first : question;
      setVisible((previous) =>
        previous.first === first && previous.last === last && previous.current === current
          ? previous
          : { first, last, current },
      );
    };
    const panel = composer.current;
    const resize = () => {
      const overlap = panel ? `calc(${panel.offsetHeight}px + var(--chat-bottom))` : '0px';
      history.style.setProperty('--overlap', overlap);
      if (pinned.current) viewport.scrollTop = viewport.scrollHeight;
      update();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(history);
    if (panel) observer.observe(panel);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    viewport.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', update);
    };
  }, [turns, ask.isPending, chat.data?.aiEnabled]);
  if (chat.isPending) return <p>Загружаем диалог…</p>;
  if (chat.isError)
    return <Button onClick={() => void chat.refetch()}>Повторить загрузку диалога</Button>;
  const empty = !turns?.length && !ask.isPending;
  return (
    <Chat aria-label="AI-аналитик" data-slot="agent-chat" data-empty={empty}>
      {empty ? (
        <div className="welcome">
          <h1>{chat.data.aiEnabled ? 'Что разберём сегодня?' : 'Данные магазина'}</h1>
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
                    <div className="user">
                      <p className="question">{turn.question}</p>
                      <div className="actions">
                        <CopyMessage text={turn.question} label="Копировать вопрос" />
                      </div>
                    </div>
                    <div className="answer">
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
                      <div className="actions">
                        <CopyMessage
                          label="Копировать ответ"
                          text={[
                            turn.answer,
                            ...turn.rows.map(
                              (row) => `${row.label} — ${formatRubExact(row.kopecks)}`,
                            ),
                          ].join('\n')}
                        />
                      </div>
                    </div>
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
              visible={visible}
              atBottom={atBottom}
              onSelect={(id) => {
                const viewport = thread.current;
                const target = viewport?.querySelector<HTMLElement>(`#turn-${id}`);
                if (viewport && target) viewport.scrollTop = target.offsetTop - 24;
              }}
            />
          )}
          {!atBottom && (
            <Button
              className="latest"
              variant="secondary"
              onPointerDown={(event) => event.preventDefault()}
              title="К последнему сообщению"
              aria-label="К последнему сообщению"
              onClick={() => {
                const viewport = thread.current;
                if (viewport) viewport.scrollTop = viewport.scrollHeight;
              }}
            >
              <CaretDown size={14} weight="bold" /> В конец
            </Button>
          )}
        </div>
      )}
      {chat.data.aiEnabled ? (
        <div className="composer" ref={composer}>
          {ask.isError && <p role="alert">{ask.error.message}</p>}
          <PromptInput pending={ask.isPending} draft={draft} onChange={changeDraft} onSend={send} />
        </div>
      ) : (
        <p className="muted">
          Аналитик не подключён. <Link to="/overview">Открыть обзор</Link>
        </p>
      )}
    </Chat>
  );
}
