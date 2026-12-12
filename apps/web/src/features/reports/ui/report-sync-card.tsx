import React, { useEffect, useState } from 'react';
import styled from '@emotion/styled';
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
import { useReportSync, type SyncStatus } from '../api/use-report-sync';
import { customWeeks, recentWeeks } from '../model/sync-period';

export type SyncCardProps = {
  shopId: string;
  connection: 'connected' | 'missing' | 'invalid';
  compact: boolean;
};

const Panel = styled(Card)`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px 20px;
  padding: 16px 20px;
  font-size: 13px;
  .summary {
    flex: 1 1 270px;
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
    overflow-wrap: anywhere;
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
    flex-basis: 100%;
    font-size: 12px;
    color: var(--muted);
  }
  .error,
  [role='alert'] {
    color: var(--danger);
  }
  .controls {
    max-width: 100%;
  }
  &[data-empty='true'] {
    flex-direction: column;
    justify-content: center;
    flex-wrap: nowrap;
    text-align: center;
    padding: 28px 20px;
    .headline {
      font-size: 17px;
      justify-content: center;
    }
    .summary,
    .footnote {
      flex: 0 1 auto;
      max-width: 390px;
    }
    .controls,
    .period {
      width: 100%;
      max-width: 340px;
    }
    .controls {
      flex-direction: column;
      align-items: stretch;
    }
    .preview {
      justify-content: center;
    }
  }
  @container overview (max-width: 760px) {
    .controls,
    .period {
      width: 100%;
    }
    .controls > button {
      flex: 1;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .spinning {
      animation: wb-spin 1.4s linear infinite;
    }
    @keyframes wb-spin {
      to {
        transform: rotate(360deg);
      }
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

function Progress({ sync }: { sync: SyncStatus }) {
  const { preview, processedRows, status, message, nextRequestAt } = sync;
  const waiting = status === 'waiting' && Date.parse(nextRequestAt) > Date.now();
  return (
    <>
      <div className="headline">
        {waiting ? <Clock size={18} /> : <ArrowsClockwise className="spinning" size={18} />}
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

export function ReportSyncCard({ shopId, connection, compact }: SyncCardProps) {
  const connected = connection === 'connected';
  const { query, start } = useReportSync(shopId, connected);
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
  return (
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
              <p className="detail">Последняя синхронизация: {stamp(sync.lastSuccessAt)}</p>
            )}
            {!sync && ready && (
              <p className="detail">
                Получите отчёты за полные недели. Отчёты с тем же номером обновятся без дублей.
              </p>
            )}
            {sync && next > now && (
              <p className="detail">
                Следующий запрос доступен {stamp(sync.nextRequestAt)}. До этого можно загрузить
                XLSX.
              </p>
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
                if (period) start.mutate(period);
              }}
            >
              <ArrowsClockwise size={16} />
              {start.isPending ? 'Запускаем…' : 'Синхронизировать'}
            </Button>
          </div>
          <div className="footnote" aria-live="polite">
            {period ? (
              <>
                <strong>Загрузим: {formatDateRange(period.dateFrom, period.dateTo)}</strong>. Первые
                суммы покажем сразу после ответа WB. Из-за лимита запросов подтвердим их не раньше
                чем через 12 часов.
              </>
            ) : (
              <span role="alert">Выберите от 1 до 12 полных прошедших недель.</span>
            )}
          </div>
        </>
      )}
    </Panel>
  );
}
