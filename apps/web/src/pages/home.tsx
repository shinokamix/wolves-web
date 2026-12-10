import React, { useRef } from 'react';
import styled from '@emotion/styled';
import { ShieldCheck, UploadSimple } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { ReportUploadCard, ReportsTable, useReportsQuery } from '@/features/reports';
import { ShopSettingsForm, useShopQuery } from '@/features/shop';
import { authClient } from '@/shared/api/auth-client';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { Button } from '@/shared/ui';
import { WorkspaceShell } from './workspace-shell';

const GuestPage = styled.div`
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;

  section {
    width: 100%;
    max-width: 460px;
    padding: 28px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 20px;
    font-size: 14px;
    font-weight: 600;
  }

  .brand-mark {
    width: 24px;
    height: 24px;
    border-radius: var(--radius);
    background: var(--text);
    color: var(--surface);
    display: grid;
    place-items: center;
    font-size: 12px;
  }

  h1 {
    margin: 0 0 8px;
    font-size: 22px;
    line-height: 1.3;
  }

  p {
    margin: 0 0 22px;
    color: var(--muted);
  }

  .row {
    display: flex;
    gap: 10px;
  }

  .trust {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--muted);
  }
`;

const Dashboard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;

  .sub {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }

  .error-box {
    padding: 14px 16px;
    background: var(--danger-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    color: var(--danger);
    font-size: 13px;
  }

  .week {
    padding: 20px 22px 18px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .week-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }

  .week-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .week-meta {
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--muted);
    font-family: var(--font-mono);
  }

  .equation {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
    grid-template-rows: auto auto auto;
    column-gap: 16px;
    row-gap: 6px;
    align-items: center;
    margin-top: 20px;
    padding-top: 18px;
    border-top: 1px solid var(--border);
  }

  .metric {
    display: grid;
    grid-template-rows: subgrid;
    grid-row: span 3;
    align-content: start;
  }

  .metric:nth-of-type(1) {
    grid-column: 1;
  }

  .metric:nth-of-type(2) {
    grid-column: 3;
  }

  .metric:nth-of-type(3) {
    grid-column: 5;
  }

  .metric-label {
    display: block;
    font-size: 13px;
    color: var(--muted);
  }

  .metric-value {
    display: block;
    font-size: 26px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .metric-foot {
    display: block;
    font-size: 12px;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .op {
    grid-row: 2;
    font-size: 18px;
    line-height: 1;
    color: var(--muted);
  }

  .op:nth-of-type(1) {
    grid-column: 2;
  }

  .op:nth-of-type(2) {
    grid-column: 4;
  }

  .negative {
    color: var(--danger);
  }

  @media (max-width: 720px) {
    .week-head {
      flex-direction: column;
    }

    .equation {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .metric {
      display: block;
    }

    .op {
      display: none;
    }

    .metric-value {
      white-space: normal;
    }
  }
`;

function rowsLabel(count: number): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) {
    return 'строк';
  }
  if (last === 1) {
    return 'строка';
  }
  if (last >= 2 && last <= 4) {
    return 'строки';
  }
  return 'строк';
}

function payoutShare(payout: number, sales: number): string | null {
  if (sales <= 0 || payout < 0) {
    return null;
  }
  return `${Math.round((payout / sales) * 100)}% от продаж`;
}

function AuthenticatedHome() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shopQuery = useShopQuery(true);
  const reportsQuery = useReportsQuery(Boolean(shopQuery.data));

  const shop = shopQuery.data ?? null;
  const reports = reportsQuery.data ?? [];
  const latest = reports[0];

  const openPicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <WorkspaceShell activeSection="overview">
      <Dashboard>
        {shopQuery.isPending ? (
          <p className="sub">Загружаем данные магазина…</p>
        ) : shopQuery.isError ? (
          <div className="error-box" role="alert">
            <span>{shopQuery.error.message}</span>
            <Button
              variant="secondary"
              onClick={() => {
                void shopQuery.refetch();
              }}
            >
              Повторить
            </Button>
          </div>
        ) : !shop ? (
          <ShopSettingsForm
            shop={null}
            title="Настройте магазин Wildberries"
            description="Дальше можно загрузить отчёт реализации."
            submitLabel="Продолжить"
          />
        ) : reportsQuery.isPending ? (
          <p className="sub">Загружаем отчёты…</p>
        ) : reportsQuery.isError ? (
          <div className="error-box" role="alert">
            <span>{reportsQuery.error.message}</span>
            <Button
              variant="secondary"
              onClick={() => {
                void reportsQuery.refetch();
              }}
            >
              Повторить
            </Button>
          </div>
        ) : (
          <>
            <ReportUploadCard compact={Boolean(latest)} fileInputRef={fileInputRef} />
            {latest ? (
              <section className="week">
                <div className="week-head">
                  <div>
                    <h2 className="week-title">
                      {formatDateRange(latest.periodStart, latest.periodEnd)}
                    </h2>
                    <p className="week-meta">
                      Отчёт №{latest.externalReportId} · {latest.lineCount}{' '}
                      {rowsLabel(latest.lineCount)}
                    </p>
                  </div>
                  <Button variant="secondary" onClick={openPicker}>
                    <UploadSimple size={16} />
                    Загрузить отчёт
                  </Button>
                </div>
                <WeekEquation
                  salesKopecks={latest.salesKopecks}
                  payoutKopecks={latest.payoutKopecks}
                />
              </section>
            ) : null}
            {reports.length > 1 ? <ReportsTable reports={reports} /> : null}
          </>
        )}
      </Dashboard>
    </WorkspaceShell>
  );
}

function WeekEquation({
  salesKopecks,
  payoutKopecks,
}: {
  salesKopecks: number;
  payoutKopecks: number;
}) {
  const withheld = salesKopecks - payoutKopecks;
  const wbPaidExtra = withheld < 0;
  const share = payoutShare(payoutKopecks, salesKopecks);

  return (
    <div className="equation">
      <div className="metric">
        <span className="metric-label">Продажи</span>
        <span className="metric-value" title={formatRubExact(salesKopecks)}>
          {formatRub(salesKopecks)}
        </span>
      </div>
      <span className="op" aria-hidden="true">
        {wbPaidExtra ? '+' : '−'}
      </span>
      <div className="metric">
        <span className="metric-label">{wbPaidExtra ? 'Доплата WB' : 'Удержал WB'}</span>
        <span className="metric-value" title={formatRubExact(Math.abs(withheld))}>
          {formatRub(Math.abs(withheld))}
        </span>
      </div>
      <span className="op" aria-hidden="true">
        =
      </span>
      <div className="metric">
        <span className="metric-label">К выплате</span>
        <span
          className={payoutKopecks < 0 ? 'metric-value negative' : 'metric-value'}
          title={formatRubExact(payoutKopecks)}
        >
          {formatRub(payoutKopecks)}
        </span>
        {share ? <span className="metric-foot">{share}</span> : null}
      </div>
    </div>
  );
}

export default function HomePage() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return null;
  }

  if (session?.user) {
    return <AuthenticatedHome />;
  }

  return (
    <GuestPage>
      <section>
        <div className="brand">
          <span className="brand-mark">W</span>
          <span>wolves-web</span>
        </div>
        <h1>
          Сколько Wildberries
          <br />
          оставил с продаж
        </h1>
        <p>
          Загрузите детализацию отчёта реализации. Покажем продажи, удержания площадки и сумму к
          выплате по каждой неделе.
        </p>
        <div className="row">
          <Button render={<Link to="/register" />} nativeButton={false}>
            Создать аккаунт
          </Button>
          <Button variant="secondary" render={<Link to="/login" />} nativeButton={false}>
            Войти
          </Button>
        </div>
        <div className="trust">
          <ShieldCheck size={16} weight="duotone" color="var(--positive)" />
          <span>Только чтение · без телефона и привязки карты</span>
        </div>
      </section>
    </GuestPage>
  );
}
