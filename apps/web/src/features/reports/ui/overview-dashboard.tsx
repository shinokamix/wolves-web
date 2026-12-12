import React, { useMemo, useRef, useState } from 'react';
import { CalendarBlank, CaretRight, UploadSimple } from '@phosphor-icons/react';
import { Badge, Button, SelectField } from '@/shared/ui';
import type { ReportSummary } from '../api/use-reports';
import { useReportSync } from '../api/use-report-sync';
import { buildOverview } from '../model/overview';
import type { AddedMarketplace, Marketplace } from '../model/marketplaces';
import { MarketplaceSyncCard } from './marketplace-sync-card';
import { ReportUploadCard } from './report-upload-card';
import { ReportSyncCard, SyncCaption, type SyncConnection } from './report-sync-card';
import { ReportsTable } from './reports-table';
import { OverviewExpenses } from './overview-expenses';
import { OverviewMetrics } from './overview-metrics';
import { OverviewTrend } from './overview-trend';
import { Dashboard } from './overview-dashboard.styles';

export function OverviewDashboard({
  reports,
  shopId,
  connection,
  marketplace,
  addedMarketplace,
}: {
  reports: ReportSummary[];
  shopId: string;
  connection: SyncConnection;
  marketplace: Marketplace;
  addedMarketplace?: AddedMarketplace;
}) {
  const [selection, setSelection] = useState('last4');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isWb = marketplace === 'wb';
  const sync = useReportSync(shopId, isWb && connection === 'connected');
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
        <div className="heading">
          <h1>Обзор</h1>
          {hasReports && (
            <div className="caption">
              <span>{periodLabel}</span>
              {isWb && connection === 'connected' && <SyncCaption query={sync.query} />}
              {comparison && <p>Сравнение с {comparison.label}</p>}
            </div>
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
            <div className="report-actions">
              <Button
                variant="secondary"
                aria-label="Загрузить XLSX"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadSimple size={16} />
                XLSX
              </Button>
              {isWb && <ReportSyncCard compact connection={connection} state={sync} />}
            </div>
          </div>
        )}
      </div>
      {isWb && !hasReports && <ReportSyncCard connection={connection} state={sync} />}
      {(marketplace === 'ozon' || marketplace === 'yandex') && addedMarketplace?.accountId && (
        <MarketplaceSyncCard
          marketplace={marketplace}
          pendingPeriod={addedMarketplace.pendingPeriod}
        />
      )}
      <ReportUploadCard
        compact={hasReports}
        fileInputRef={fileInputRef}
        marketplace={marketplace}
      />
      {hasReports && <OverviewMetrics current={current} previous={comparison?.totals} />}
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
