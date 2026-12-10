import React from 'react';
import styled from '@emotion/styled';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import type { ReportSummary } from '../api/use-reports';

export interface ReportsTableProps {
  reports: ReportSummary[];
}

const Card = styled.section`
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  overflow: hidden;

  .toolbar {
    padding: 14px 18px;
    border-bottom: 1px solid var(--border);
  }

  h2 {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }

  .scroll {
    overflow-x: auto;
  }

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

  tbody tr:hover {
    background: var(--bg);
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

function formatPercent(part: number, total: number): string | null {
  if (total <= 0) {
    return null;
  }
  return `${((Math.abs(part) / total) * 100).toFixed(0)}%`;
}

export function ReportsTable({ reports }: ReportsTableProps) {
  const totalSales = reports.reduce((sum, item) => sum + item.salesKopecks, 0);
  const totalPayout = reports.reduce((sum, item) => sum + item.payoutKopecks, 0);
  const totalWithheld = totalSales - totalPayout;

  return (
    <Card>
      <div className="toolbar">
        <h2>Недели</h2>
      </div>

      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Период</th>
              <th className="num">Продажи</th>
              <th className="num">Удержал WB</th>
              <th className="num">К выплате</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => {
              const wbWithheld = report.salesKopecks - report.payoutKopecks;
              const withheldShare =
                wbWithheld > 0 ? formatPercent(wbWithheld, report.salesKopecks) : null;
              return (
                <tr key={report.id}>
                  <td>
                    <div className="period-main">
                      {formatDateRange(report.periodStart, report.periodEnd)}
                    </div>
                    <div className="period-sub">
                      №{report.externalReportId} · {report.lineCount} опер.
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
                <td className="num" title={formatRubExact(totalSales)}>
                  {formatRub(totalSales)}
                </td>
                <td className="num muted-num" title={formatRubExact(totalWithheld)}>
                  {formatRub(totalWithheld)}
                </td>
                <td
                  className={totalPayout < 0 ? 'num payout negative' : 'num payout'}
                  title={formatRubExact(totalPayout)}
                >
                  {formatRub(totalPayout)}
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </Card>
  );
}
