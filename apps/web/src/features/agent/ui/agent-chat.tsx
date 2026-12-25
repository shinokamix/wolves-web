import React, { useLayoutEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { Link } from '@tanstack/react-router';
import { CaretDown, Check, Copy, WarningCircle } from '@phosphor-icons/react';
import { SessionExpired } from '@/shared/lib/request-error';
import { Button, ChartCard, LoadError, Skeleton, subtleGlassSurface } from '@/shared/ui';
import { isFeatureEnabled } from '@/shared/config';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import type { Turn } from '../model/turn';
import { useAgent } from '../api/use-agent';
import { PromptInput } from './prompt-input';
import { TurnRail } from './turn-rail';

const Chat = styled.section`
  --chat-width: min(46rem, 100% - 96px);
  --actions-h: 24px;
  @media (max-width: 767px) {
    --chat-width: calc(100% - 24px);
  }
  @media (pointer: coarse) {
    --actions-h: 32px;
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
  .loading,
  .chat-notice {
    width: var(--chat-width);
    margin: auto;
  }
  .loading {
    display: grid;
    gap: 24px;
    flex: 1;
    grid-template-rows: auto 1fr auto;
    margin-block: 24px 0;
    overflow: hidden;
  }
  .loading > div {
    border-radius: var(--radius-panel);
  }
  .loading > :first-child {
    width: 52%;
    height: 46px;
    justify-self: end;
  }
  .loading > :nth-child(2) {
    width: 78%;
    height: min(96px, 100%);
  }
  .loading > :last-child {
    height: 48px;
  }
  .chat-notice {
    padding: 16px 0;
  }
  .error-message a {
    color: inherit;
    text-underline-offset: 3px;
  }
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
  .thread {
    margin-bottom: calc(-1 * var(--overlap, 0px));
    scroll-padding-bottom: var(--overlap, 0px);
    overflow-anchor: none;
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
  }
  .messages {
    padding: 24px 0 calc(var(--overlap, 0px) + 24px);
    width: var(--chat-width);
    margin: auto;
    display: flex;
    flex-direction: column;
  }
  button.latest[data-variant='secondary']:not([data-disabled]) {
    ${subtleGlassSurface}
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
  article {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding-bottom: 4px;
  }
  .user {
    position: relative;
    align-self: flex-end;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    max-width: min(80%, 32rem);
  }
  .bubble,
  .reply {
    border-radius: var(--radius-panel);
    padding: 12px 16px;
    width: fit-content;
    max-width: 100%;
  }
  .question {
    margin: 0;
    font-size: 14px;
    line-height: 1.625;
    white-space: pre-wrap;
    background: color-mix(in srgb, var(--text) 13%, transparent);
  }
  .reply {
    background: color-mix(in srgb, var(--text) 6%, transparent);
    max-width: min(100%, 38rem);
  }
  .answer {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    max-width: min(100%, 38rem);
  }
  .chart-message {
    container-type: inline-size;
    width: min(100%, 38rem);
  }
  .answer .reply {
    font-size: 14px;
    line-height: 1.625;
    color: color-mix(in srgb, var(--text) 90%, transparent);
    > * {
      margin: 0;
    }
    > * + * {
      margin-top: 12px;
    }
    li > :where(p, ul, ol) {
      margin-block: 4px;
    }
    :where(h1, h2, h3, h4) {
      font-size: 1.1em;
      font-weight: 600;
    }
    p {
      white-space: pre-line;
    }
    :where(ul, ol) {
      padding-left: 24px;
    }
    :where(a, code) {
      color: var(--text);
    }
    :where(pre, code) {
      font: 13px/1.5 var(--font-mono);
    }
    :not(pre) > code {
      background: var(--input);
      border-radius: var(--radius-sm);
      padding-inline: 4px;
    }
    pre {
      overflow-x: auto;
      background: var(--bg);
      border-radius: var(--radius);
      padding: 12px;
    }
    table {
      display: block;
      overflow-x: auto;
      border-collapse: collapse;
      font-variant-numeric: tabular-nums;
    }
    :where(th, td) {
      text-align: start;
      padding: 6px 12px 6px 0;
      border-bottom: 1px solid var(--input);
    }
  }
  .error-message {
    margin-bottom: 12px;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    background: var(--danger-bg);
    color: var(--danger);
    font-size: 14px;
    line-height: 1.625;
  }
  .error-message svg {
    flex: none;
    margin-top: 3px;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--actions-h);
    color: var(--muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
  .actions button {
    padding: 0;
    width: var(--actions-h);
    height: var(--actions-h);
    border-radius: var(--radius-sm);
  }
  .user .actions {
    justify-content: flex-end;
    margin-right: 4px;
  }
  .answer .actions {
    margin-left: 4px;
  }
  @media (hover: hover) and (pointer: fine) {
    .user:not(:hover, :focus-within) .actions,
    .answer:not(:hover, :focus-within) .actions {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .actions {
      transition: opacity 200ms;
    }
    .reply[data-enter] {
      transition:
        opacity var(--motion-enter),
        transform var(--motion-enter);
      @starting-style {
        opacity: 0;
        transform: translateY(6px);
      }
    }
    .answer + .answer .reply[data-enter] {
      transition-delay: 50ms;
    }
  }
  .waiting {
    width: fit-content;
    margin-left: 4px;
    font-size: 14px;
    line-height: 26px;
    color: var(--muted);
    @media (prefers-reduced-motion: no-preference) and (forced-colors: none) {
      background-image:
        linear-gradient(to right, transparent, var(--text), transparent),
        linear-gradient(#8f8f8f, #8f8f8f);
      background-repeat: no-repeat;
      background-size:
        4.5rem 100%,
        100% 100%;
      background-clip: text;
      color: transparent;
      animation: pulse-wait 2.2s steps(30) infinite;
    }
  }
  @keyframes pulse-wait {
    from {
      background-position:
        -4.5rem 0,
        0 0;
    }
    to {
      background-position:
        calc(100% + 4.5rem) 0,
        0 0;
    }
  }
  &[data-empty='true'] > :last-child {
    margin-bottom: auto;
  }
  .muted {
    color: var(--muted);
    font-size: 13px;
  }
  .muted a {
    color: var(--text);
    text-underline-offset: 3px;
  }
  .actions [role='alert'] {
    color: var(--danger);
  }
`;

export function ChatSkeleton() {
  return (
    <Chat data-slot="agent-chat">
      <div className="loading" role="status" aria-label="Загружаем диалог">
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    </Chat>
  );
}

function Timestamp({ at }: { at?: number }) {
  if (!at) return null;
  const date = new Date(at);
  return (
    <time className="stamp" title={date.toLocaleString('ru-RU')}>
      {date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
    </time>
  );
}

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

function UserMessage({
  id,
  question,
  createdAt,
}: {
  id?: string;
  question: string;
  createdAt?: number;
}) {
  return (
    <div className="user" id={id}>
      <p className="bubble question">{question}</p>
      <div className="actions">
        <Timestamp at={createdAt} />
        <CopyMessage text={question} label="Копировать вопрос" />
      </div>
    </div>
  );
}

function AssistantMessage({
  text,
  at,
  entered,
  interrupted,
}: {
  text: string;
  at?: number;
  entered: boolean;
  interrupted?: boolean;
}) {
  if (!text && !interrupted) return null;
  return (
    <div className="answer">
      {text && (
        <div className="reply" data-enter={entered ? '' : undefined}>
          <Markdown skipHtml disallowedElements={['img']} remarkPlugins={[remarkGfm]}>
            {text}
          </Markdown>
        </div>
      )}
      {interrupted && <p className="muted">Ответ остановлен</p>}
      {text && (
        <div className="actions">
          <CopyMessage label="Копировать сообщение" text={text} />
          <Timestamp at={at} />
        </div>
      )}
    </div>
  );
}

const MessageRow = React.memo(function MessageRow({
  turn,
  entered,
}: {
  turn: Turn;
  entered: boolean;
}) {
  const completedAt = turn.createdAt ? turn.createdAt + (turn.durationMs ?? 0) : undefined;
  return (
    <article>
      <UserMessage id={`turn-${turn.id}`} question={turn.question} createdAt={turn.createdAt} />
      {turn.preamble && (
        <AssistantMessage text={turn.preamble} at={completedAt} entered={entered} />
      )}
      {isFeatureEnabled('ai-agent-charts') &&
        turn.charts?.map((chart, index) => (
          <div className="chart-message" key={index}>
            <ChartCard {...chart} />
          </div>
        ))}
      <AssistantMessage
        text={turn.answer}
        at={completedAt}
        entered={entered}
        interrupted={turn.interrupted}
      />
    </article>
  );
});

type Attempt = { status?: string; question: string; createdAt: number; error: Error | null };

function AttemptRow({ attempt }: { attempt: Attempt }) {
  return (
    <article>
      <UserMessage question={attempt.question} createdAt={attempt.createdAt} />
      {attempt.error ? (
        <div className="reply error-message" role="alert" data-enter="">
          <WarningCircle size={16} weight="fill" aria-hidden="true" />
          <span>
            {attempt.error.message}{' '}
            {attempt.error instanceof SessionExpired && <Link to="/login">Войти</Link>}
          </span>
        </div>
      ) : (
        <div className="waiting" role="status">
          {attempt.status ?? 'Думаю…'}
        </div>
      )}
    </article>
  );
}

type View = { top: number; atBottom: boolean };
const views = new Map<string, View>();

function Timeline({
  shopId,
  turns,
  attempt,
  enteredId,
}: {
  shopId: string;
  turns: Turn[];
  attempt: Attempt | null;
  enteredId: number | null;
}) {
  const thread = useRef<HTMLDivElement>(null);
  const [view] = useState<View>(() => views.get(shopId) ?? { top: 0, atBottom: true });

  const [atBottom, setAtBottom] = useState(view.atBottom);
  const [visible, setVisible] = useState({ first: 0, last: 0, current: 0 });
  const pendingAt = useRef<number | null>(null);
  const pendingSince = attempt?.createdAt ?? null;
  useLayoutEffect(() => {
    const viewport = thread.current;
    if (!viewport) return undefined;
    const items = viewport.querySelectorAll('article');
    const update = () => {
      const top = viewport.getBoundingClientRect().top;
      const bottom = top + viewport.clientHeight;
      view.top = viewport.scrollTop;
      view.atBottom = viewport.scrollHeight - viewport.clientHeight - view.top <= 2;
      setAtBottom(view.atBottom);
      let first = 0,
        last = 0;
      for (const [index, item] of items.entries()) {
        const rect = item.getBoundingClientRect();
        if (rect.top >= bottom) break;
        if (rect.bottom <= top) first = index + 1;
        last = index;
      }
      const current =
        (items[first]?.getBoundingClientRect().top ?? top) < top - 24 && first < last
          ? first + 1
          : first;
      setVisible((old) =>
        old.first === first && old.last === last && old.current === current
          ? old
          : { first, last, current },
      );
    };
    const resize = () => {
      if (view.atBottom) viewport.scrollTop = viewport.scrollHeight;
      update();
    };
    if (pendingSince !== null && pendingAt.current !== pendingSince) view.atBottom = true;
    pendingAt.current = pendingSince;
    if (!view.atBottom) viewport.scrollTop = view.top;
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    viewport.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('scroll', update);
      views.set(shopId, view);
    };
  }, [view, shopId, turns.length, pendingSince]);

  return (
    <div className="history">
      <div className="thread" role="log" aria-label="История диалога" tabIndex={0} ref={thread}>
        <div className="messages">
          {turns.map((turn) => (
            <MessageRow key={turn.id} turn={turn} entered={turn.id === enteredId} />
          ))}
          {attempt && <AttemptRow attempt={attempt} />}
        </div>
      </div>
      {turns.length > 1 && (
        <TurnRail
          turns={turns}
          visible={visible}
          atBottom={atBottom}
          onSelect={(id) => {
            const viewport = thread.current;
            const target = viewport?.querySelector<HTMLElement>(`#turn-${id}`);
            if (viewport && target)
              viewport.scrollTop +=
                target.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 24;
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
  );
}

export function AgentChat({ shopId }: { shopId: string }) {
  const { chat, ask, stop, status } = useAgent(shopId);
  const [draft, setDraft] = useState('');
  const composer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = composer.current;
    const root = panel?.closest<HTMLElement>('[data-slot="agent-chat"]');
    if (!panel || !root) return undefined;
    const resize = () => {
      root.style.setProperty('--overlap', `calc(${panel.offsetHeight}px + var(--chat-bottom))`);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(panel);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--overlap');
    };
  }, [chat.data?.aiEnabled]);
  function send(question: string) {
    setDraft('');
    ask.mutate(question.trim(), { onError: () => setDraft(question) });
  }
  if (chat.isPending) return <ChatSkeleton />;
  const notice = chat.isError && (
    <div className="chat-notice">
      <LoadError error={chat.error} retry={() => void chat.refetch()} />
    </div>
  );
  if (!chat.data || chat.error instanceof SessionExpired)
    return <Chat data-slot="agent-chat">{notice}</Chat>;
  const turns = chat.data.turns;
  const attempt =
    ask.isPending || (ask.isError && ask.error.name !== 'AbortError')
      ? {
          status,
          question: ask.variables,
          createdAt: ask.submittedAt,
          error: ask.error,
        }
      : null;
  const empty = !turns.length && !attempt;
  return (
    <Chat aria-label="AI-аналитик" data-slot="agent-chat" data-empty={empty}>
      {notice}
      {empty ? (
        <div className="welcome">
          <h1>{chat.data.aiEnabled ? 'Что разберём сегодня?' : 'Данные магазина'}</h1>
        </div>
      ) : (
        <Timeline
          shopId={shopId}
          turns={turns}
          attempt={attempt}
          enteredId={ask.data?.id ?? null}
        />
      )}
      {chat.data.aiEnabled ? (
        <div className="composer" ref={composer}>
          <PromptInput
            onStop={ask.isPending ? stop : undefined}
            pending={ask.isPending}
            draft={draft}
            onChange={setDraft}
            onSend={send}
          />
        </div>
      ) : (
        <p className="muted">
          Аналитик не подключён. <Link to="/overview">Открыть обзор</Link>
        </p>
      )}
    </Chat>
  );
}
