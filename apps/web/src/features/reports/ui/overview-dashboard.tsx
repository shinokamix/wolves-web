import React, { useMemo, useRef, useState } from 'react';
import { CalendarBlank, CaretRight, TrendDown, TrendUp, UploadSimple } from '@phosphor-icons/react';
import { formatRub, formatRubExact } from '@/shared/lib/format';
import { Badge, Button, Card, Hint, SelectField } from '@/shared/ui';
import type { ReportSummary } from '../api/use-reports';
import { buildOverview, changePercent, formatPercent } from '../model/overview';
import { ReportUploadCard } from './report-upload-card';
import { ReportSyncCard, type SyncCardProps } from './report-sync-card';
import { ReportsTable } from './reports-table';
import { OverviewExpenses } from './overview-expenses';
import { OverviewTrend } from './overview-trend';
import { Dashboard } from './overview-dashboard.styles';

function Metric({
  label,
  value,
  previous,
  description,
  context,
  danger = false,
}: {
  label: string;
  value: number;
  previous?: number;
  description: string;
  context?: string;
  danger?: boolean;
}) {
  const change = previous === undefined ? null : changePercent(value, previous);
  return (
    <Card className="metric-card" aria-label={label}>
      <div className="metric-header">
        <div className="metric-label">
          {label}
          <Hint label={`О показателе «${label}»`}>{description}</Hint>
        </div>
        {change !== null ? (
          <Badge>
            {change < 0 && <TrendDown size={12} />}
            {change > 0 && <TrendUp size={12} />}
            {change > 0 ? '+' : ''}
            {formatPercent(change)}
          </Badge>
        ) : null}
      </div>
      <strong className={`metric-value${danger ? ' negative' : ''}`} title={formatRubExact(value)}>
        {formatRub(value)}
      </strong>
      {context ? <p className="metric-context">{context}</p> : null}
    </Card>
  );
}

export function OverviewDashboard({
  reports,
  shopId,
  connection,
}: { reports: ReportSummary[] } & Pick<SyncCardProps, 'connection' | 'shopId'>) {
  const [selection, setSelection] = useState('last4');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    active,
    options,
    selected,
    comparison,
    selectedReports,
    current,
    periodLabel,
    hasHistory,
  } = useMemo(() => buildOverview(reports, selection), [reports, selection]);
  const hasReports = reports.length > 0;
  return (
    <Dashboard data-empty={!hasReports}>
      <div className="toolbar">
        <div>
          <h1>Обзор</h1>
          {hasReports && (
            <p className="caption">
              {periodLabel}
              {comparison && <span className="comparison">Сравнение с {comparison.label}</span>}
            </p>
          )}
        </div>
        {hasReports && (
          <div className="actions">
            {hasHistory && (
              <SelectField
                className="period-select"
                label="Отчётный период"
                value={active}
                onValueChange={setSelection}
                icon={<CalendarBlank size={15} />}
                items={options}
              />
            )}
            <Button
              variant="secondary"
              className="upload-report"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadSimple size={16} />
              Загрузить XLSX
            </Button>
          </div>
        )}
      </div>
      <ReportSyncCard compact={hasReports} shopId={shopId} connection={connection} />
      <ReportUploadCard compact={hasReports} fileInputRef={fileInputRef} />
      {hasReports && (
        <div className="metrics">
          <Metric
            label="Продажи"
            context="За вычетом возвратов"
            value={current.sales}
            previous={comparison?.totals.sales}
            description="Стоимость проданных товаров минус сумма возвратов по отчётам WB."
          />
          <Metric
            label="К выплате"
            context={
              current.unclassifiedCount
                ? 'Без нераспознанных сумм'
                : current.rate === null
                  ? undefined
                  : `${formatPercent(100 - current.rate)} от продаж`
            }
            value={current.payout}
            previous={comparison?.totals.payout}
            description="Начисления WB за вычетом удержаний. Себестоимость и налоги не учтены."
            danger={current.payout < 0}
          />
          <Metric
            label="Удержания WB"
            context={current.rate === null ? undefined : `${formatPercent(current.rate)} от продаж`}
            value={current.withheld}
            previous={comparison?.totals.withheld}
            description="Разница продаж и начислений WB. Доплаты и компенсации уменьшают удержания."
          />
        </div>
      )}
      {hasReports && (
        <div className="charts">
          <OverviewTrend
            periods={selected}
            previous={comparison?.periods}
            onShowHistory={hasHistory ? () => setSelection('all') : undefined}
          />
          <OverviewExpenses
            key={active}
            reports={selectedReports}
            totals={current}
            onUpload={() => fileInputRef.current?.click()}
          />
        </div>
      )}
      {hasReports && (
        <details className="report-archive">
          <summary>
            <span className="archive-title">
              <CaretRight className="archive-chevron" size={15} />
              Отчёты <Badge>{selectedReports.length}</Badge>
            </span>
            <span className="archive-statuses">
              {current.missingReports > 0 ? (
                <span className="archive-status">Нет детализации: {current.missingReports}</span>
              ) : null}
              {current.unclassifiedCount > 0 ? (
                <span className="archive-status">
                  Не распознано операций: {current.unclassifiedCount}
                </span>
              ) : null}
            </span>
          </summary>
          <ReportsTable reports={selectedReports} totals={current} />
        </details>
      )}
    </Dashboard>
  );
}
