import React, { useEffect, useState } from 'react';
import styled from '@emotion/styled';
import { Popover } from '@base-ui/react/popover';
import { Link } from '@tanstack/react-router';
import {
  ArrowsClockwise,
  CalendarBlank,
  CheckCircle,
  Clock,
  CloudArrowDown,
  WarningCircle,
} from '@phosphor-icons/react';
import { formatDateRange, formatRubExact } from '@/shared/lib/format';
import { Button, Card, SelectField, TextField } from '@/shared/ui';
import type { useReportSync, SyncStatus } from '../api/use-report-sync';
import { customWeeks, recentWeeks } from '../model/sync-period';

export type SyncConnection = 'connected' | 'missing' | 'invalid';
type SyncState = ReturnType<typeof useReportSync>;
type SyncCardProps = {
  state: SyncState;
  connection: SyncConnection;
  compact?: boolean;
};

const Panel = styled(Card)`
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  font-size: 13px;
  h2,
  p {
    margin: 0;
  }
  &[data-empty='false'] {
    width: min(360px, calc(100vw - 32px));
    max-height: var(--available-height);
    overflow-y: auto;
    align-items: stretch;
    border-radius: var(--radius);
  }
  .summary {
    min-width: 0;
  }
  .headline,
  .controls,
  .period,
  .dates {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .headline {
    font-size: 14px;
    font-weight: 600;
  }
  .headline svg {
    flex-shrink: 0;
  }
  .detail {
    color: var(--muted);
    margin-top: 4px;
    line-height: 1.55;
  }
  .preview {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 24px;
    margin-top: 8px;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  .preview strong {
    display: block;
    font-weight: 600;
    font-size: 18px;
    color: var(--text);
    white-space: nowrap;
  }
  .period {
    flex-direction: column;
    align-items: stretch;
    max-width: 100%;
  }
  .dates {
    align-items: start;
  }
  .dates > div {
    flex: 1;
    min-width: 138px;
  }
  .dates .meta:empty {
    display: none;
  }
  .footnote {
    font-size: 12px;
    color: var(--muted);
  }
  .error,
  [role='alert'] {
    color: var(--danger);
  }
  .controls {
    width: 100%;
    flex-direction: column;
    align-items: stretch;
  }
  .period {
    width: 100%;
  }
  .dates input {
    min-width: 0;
  }
  &[data-empty='true'] {
    justify-content: center;
    text-align: center;
    padding: 28px 20px;
    .headline {
      font-size: 17px;
      justify-content: center;
    }
    .summary,
    .footnote {
      max-width: 390px;
    }
    .controls {
      max-width: 340px;
    }
    .preview {
      justify-content: center;
    }
  }
`;

const stamp = (value: string) =>
  new Date(value).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Moscow',
  }) + ' мск';
const presets = [
  { value: '1', label: 'Прошлая неделя' },
  { value: '4', label: 'Последние 4 недели' },
  { value: '12', label: 'Последние 12 недель' },
  { value: 'custom', label: 'Другой период' },
];

const relative = new Intl.RelativeTimeFormat('ru-RU');

function UpdatedAt({ value }: { value: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.floor((now - Date.parse(value)) / 60000);
  const label =
    minutes < 1
      ? 'только что'
      : minutes < 60
        ? relative.format(-minutes, 'minute')
        : minutes < 1440
          ? relative.format(-Math.floor(minutes / 60), 'hour')
          : relative.format(-Math.floor(minutes / 1440), 'day');
  return (
    <time dateTime={value} title={stamp(value)}>
      Обновлено {label}
    </time>
  );
}

export function SyncCaption({ query }: { query: SyncState['query'] }) {
  const sync = query.data;
  if (query.isError) return <span role="alert">Статус WB недоступен</span>;
  if (!sync) return null;
  if (sync.status === 'failed') return <span role="alert">Ошибка синхронизации</span>;
  if (sync.status === 'waiting')
    return <span role="status">Продолжим {stamp(sync.nextRequestAt)}</span>;
  if (sync.status !== 'completed') return <span role="status">Получаем отчёты…</span>;
  if (!sync.processedRows) return <span role="status">Новых отчётов нет</span>;
  return sync.lastSuccessAt ? <UpdatedAt value={sync.lastSuccessAt} /> : null;
}

function Progress({ sync }: { sync: SyncStatus }) {
  const { preview, processedRows, status, message, nextRequestAt } = sync;
  const waiting = status === 'waiting' && Date.parse(nextRequestAt) > Date.now();
  return (
    <>
      <div className="headline">
        {waiting ? <Clock size={18} /> : <ArrowsClockwise size={18} />}
        {waiting
          ? preview
            ? 'Предварительные итоги'
            : 'Загрузка приостановлена'
          : 'Получаем отчёты Wildberries…'}
      </div>
      <p className="detail">
        {formatDateRange(sync.dateFrom, sync.dateTo)}
        {processedRows > 0 && ` · Получено операций: ${processedRows.toLocaleString('ru-RU')}`}
      </p>
      {preview && (
        <>
          <div className="preview">
            <span>
              Продажи <strong>{formatRubExact(preview.salesKopecks)}</strong>
            </span>
            <span>
              К выплате <strong>{formatRubExact(preview.payoutKopecks)}</strong>
            </span>
            <span>
              Удержания WB{' '}
              <strong>{formatRubExact(preview.salesKopecks - preview.payoutKopecks)}</strong>
            </span>
          </div>
          <p className="detail">
            {preview.unclassifiedCount > 0 && `Вне расчёта: ${preview.unclassifiedCount}. `}Обновим
            обзор, когда WB подтвердит, что все строки получены.
          </p>
        </>
      )}
      <p className="detail">
        {message} {waiting && `Продолжим автоматически ${stamp(nextRequestAt)}. `}Страницу можно
        закрыть.
      </p>
    </>
  );
}

export function ReportSyncCard({
  state: { query, start },
  connection,
  compact = false,
}: SyncCardProps) {
  const connected = connection === 'connected';
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState('1');
  const [custom, setCustom] = useState(() => recentWeeks(1));
  const [now, setNow] = useState(Date.now);
  const sync = query.data;
  const next = sync ? Date.parse(sync.nextRequestAt) : 0;
  useEffect(() => {
    if (!next || next <= now) return undefined;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, next - Date.now() + 100));
    return () => clearTimeout(timer);
  }, [next, now]);

  if (!connected && compact)
    return (
      <Button render={<Link to="/settings" />} nativeButton={false}>
        {connection === 'missing' ? 'Подключить WB' : 'Обновить токен'}
      </Button>
    );
  if (!connected)
    return (
      <Panel data-empty={!compact}>
        {!compact && <CloudArrowDown size={34} weight="duotone" />}
        <div className="summary">
          <h2 className="headline">
            {connection === 'missing' ? 'Отчёты из Wildberries' : 'Проверьте подключение WB'}
          </h2>
          <p className="detail">
            {connection === 'missing'
              ? 'Подключите магазин, чтобы получать продажи, удержания и выплаты без файлов.'
              : 'Обновите токен в настройках. Сохранённые отчёты останутся доступны.'}
          </p>
        </div>
        <Button render={<Link to="/settings" />} nativeButton={false}>
          {connection === 'missing' ? 'Подключить Wildberries' : 'Открыть настройки'}
        </Button>
      </Panel>
    );

  const active =
    sync && (sync.status === 'queued' || sync.status === 'running' || sync.status === 'waiting');
  const ready = !active && !query.isError && !query.isPending && next <= now;
  const period =
    preset === 'custom' ? customWeeks(custom.dateFrom, custom.dateTo) : recentWeeks(Number(preset));
  const failed = sync?.status === 'failed';
  const complete = sync?.status === 'completed';
  const panel = (
    <Panel data-empty={!compact}>
      {!compact && !sync && <CloudArrowDown size={34} weight="duotone" />}
      <div className="summary" role="status" aria-atomic="true">
        {active ? (
          <Progress sync={sync} />
        ) : (
          <>
            <h2 className="headline">
              {failed ? (
                <>
                  <WarningCircle size={18} className="error" />
                  Синхронизация не завершена
                </>
              ) : complete ? (
                <>
                  <CheckCircle size={18} color="var(--positive)" />
                  {sync.processedRows
                    ? 'Отчёты синхронизированы'
                    : 'За этот период отчётов пока нет'}
                </>
              ) : (
                'Отчёты из Wildberries'
              )}
            </h2>
            {query.isPending && <p className="detail">Проверяем статус…</p>}
            {failed && (
              <p className="detail">
                {formatDateRange(sync.dateFrom, sync.dateTo)} · {sync.message}{' '}
                {compact && 'Сохранённые отчёты не изменились.'}
              </p>
            )}
            {complete && (
              <p className="detail">
                {formatDateRange(sync.dateFrom, sync.dateTo)} ·{' '}
                {sync.processedRows
                  ? `Новых: ${sync.created} · Обновлено: ${sync.updated} · Операций: ${sync.processedRows.toLocaleString('ru-RU')}`
                  : 'WB мог ещё не сформировать отчёт.'}
              </p>
            )}
            {sync?.lastSuccessAt && (
              <p className="detail">Последняя проверка: {stamp(sync.lastSuccessAt)}</p>
            )}
            {!sync && ready && (
              <p className="detail">
                Выберите полные недели. Отчёты с тем же номером обновятся без дублей.
              </p>
            )}
            {sync && next > now && (
              <p className="detail">Следующий запрос — {stamp(sync.nextRequestAt)}.</p>
            )}
          </>
        )}
        {query.isError && <p role="alert">Не удалось проверить статус синхронизации.</p>}
        {ready && start.isError && <p role="alert">{start.error.message}</p>}
      </div>
      {failed && !ready && !query.isError && (
        <Button variant="secondary" nativeButton={false} render={<Link to="/settings" />}>
          Проверить подключение
        </Button>
      )}
      {query.isError && (
        <Button
          variant="secondary"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Проверить снова
        </Button>
      )}
      {ready && (
        <>
          <div className="controls">
            <div className="period">
              <SelectField
                icon={<CalendarBlank size={16} />}
                value={preset}
                items={presets}
                label="Период синхронизации"
                onValueChange={setPreset}
              />
              {preset === 'custom' && (
                <div className="dates">
                  <TextField
                    name="dateFrom"
                    label="С"
                    type="date"
                    min="2024-01-29"
                    max={recentWeeks(1).dateTo}
                    value={custom.dateFrom}
                    onChange={(event) => setCustom({ ...custom, dateFrom: event.target.value })}
                  />
                  <TextField
                    name="dateTo"
                    label="По"
                    type="date"
                    min={custom.dateFrom}
                    max={recentWeeks(1).dateTo}
                    value={custom.dateTo}
                    onChange={(event) => setCustom({ ...custom, dateTo: event.target.value })}
                  />
                </div>
              )}
            </div>
            <Button
              disabled={!period || start.isPending}
              onClick={() => {
                if (period) start.mutate(period, { onSuccess: () => setOpen(false) });
              }}
            >
              <ArrowsClockwise size={16} />
              {start.isPending ? 'Запускаем…' : compact ? 'Загрузить отчёты' : 'Синхронизировать'}
            </Button>
          </div>
          <div className="footnote" aria-live="polite">
            {period ? (
              <>
                <strong>{formatDateRange(period.dateFrom, period.dateTo)}</strong> · Первые суммы —
                после ответа WB. Подтверждение — не раньше чем через 12 часов.
              </>
            ) : (
              <span role="alert">Выберите от 1 до 12 полных прошедших недель.</span>
            )}
          </div>
        </>
      )}
    </Panel>
  );
  if (!compact) return panel;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Button render={<Popover.Trigger />}>
        <ArrowsClockwise size={16} />
        {ready ? 'Синхронизировать' : active && sync.preview ? 'Первые итоги' : 'Синхронизация'}
      </Button>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={8} style={{ zIndex: 60 }}>
          <Popover.Popup aria-label="Синхронизация Wildberries">{panel}</Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
