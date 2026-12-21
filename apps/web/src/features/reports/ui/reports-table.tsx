import React from 'react';
import styled from '@emotion/styled';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import type { ReportSummary } from '../api/use-reports';

import { formatPercent, type ReportTotals } from '../model/overview';

interface ReportsTableProps {
  totals: ReportTotals;
  reports: ReportSummary[];
}

const Table = styled.div`
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }

  thead {
    background: var(--bg);
  }

  th {
    height: 36px;
    padding: 0 18px;
    text-align: left;
    font-size: 12px;
    font-weight: 500;
    color: var(--muted);
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
  }

  td {
    padding: 12px 18px;
    border-bottom: 1px solid var(--border);
    vertical-align: middle;
  }

  @media (hover: hover) {
    tbody tr:hover {
      background: var(--bg);
    }
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  tfoot td {
    height: 44px;
    padding: 0 18px;
    border-top: 1px solid var(--border);
    background: var(--bg);
    font-weight: 600;
  }

  .period-main {
    font-weight: 500;
    white-space: nowrap;
  }

  .period-sub {
    margin-top: 2px;
    font-size: 11px;
    color: var(--muted);
    font-family: var(--font-mono);
    white-space: nowrap;
  }

  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .muted-num {
    color: var(--muted);
  }

  .share {
    margin-left: 6px;
    font-size: 11px;
    color: var(--muted);
    font-family: var(--font-mono);
  }

  .payout {
    font-weight: 600;
  }

  .negative {
    color: var(--danger);
  }
`;

export function ReportsTable({ reports, totals }: ReportsTableProps) {
  return (
    <Table>
      <table>
        <thead>
          <tr>
            <th>Период</th>
            <th className="num">Продажи</th>
            <th className="num">Удержания WB</th>
            <th className="num">К выплате</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => {
            const wbWithheld = report.salesKopecks - report.payoutKopecks;
            const withheldShare =
              report.salesKopecks > 0
                ? formatPercent((100 * wbWithheld) / report.salesKopecks)
                : null;
            return (
              <tr key={report.id}>
                <td>
                  <div className="period-main">
                    {formatDateRange(report.periodStart, report.periodEnd)}
                  </div>
                  <div className="period-sub">
                    №{report.externalReportId} · {report.lineCount} опер.
                    {!report.breakdown && ' · Нет детализации'}
                    {report.unclassifiedCount > 0 && ` · Вне расчёта: ${report.unclassifiedCount}`}
                  </div>
                </td>
                <td className="num" title={formatRubExact(report.salesKopecks)}>
                  {formatRub(report.salesKopecks)}
                </td>
                <td className="num muted-num" title={formatRubExact(wbWithheld)}>
                  {formatRub(wbWithheld)}
                  {withheldShare ? <span className="share">{withheldShare}</span> : null}
                </td>
                <td
                  className={report.payoutKopecks < 0 ? 'num payout negative' : 'num payout'}
                  title={formatRubExact(report.payoutKopecks)}
                >
                  {formatRub(report.payoutKopecks)}
                </td>
              </tr>
            );
          })}
        </tbody>
        {reports.length > 1 ? (
          <tfoot>
            <tr>
              <td>Всего</td>
              <td className="num" title={formatRubExact(totals.sales)}>
                {formatRub(totals.sales)}
              </td>
              <td className="num muted-num" title={formatRubExact(totals.withheld)}>
                {formatRub(totals.withheld)}
              </td>
              <td
                className={totals.payout < 0 ? 'num payout negative' : 'num payout'}
                title={formatRubExact(totals.payout)}
              >
                {formatRub(totals.payout)}
              </td>
            </tr>
          </tfoot>
        ) : null}
      </table>
    </Table>
  );
}
