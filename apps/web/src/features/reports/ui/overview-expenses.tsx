import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Backdrop, Details, ExpensePanel } from './overview-expenses.styles';
import { CaretRight, X } from '@phosphor-icons/react';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { Button, Hint, SelectField } from '@/shared/ui';
import { useReportOperations, type ReportSummary } from '../api/use-reports';
import { expenseCategories, type ReportTotals, type ExpenseCategory } from '../model/overview';

function OperationList({ reportId, category }: { reportId: string; category: ExpenseCategory }) {
  const [offset, setOffset] = useState(0);
  const query = useReportOperations(reportId, category, offset);
  if (query.isPending)
    return (
      <p className="caption" role="status">
        Загружаем исходные операции…
      </p>
    );
  if (query.isError)
    return (
      <div className="notice error" role="alert">
        {query.error.message}
        <Button
          variant="secondary"
          onClick={() => {
            void query.refetch();
          }}
        >
          Повторить
        </Button>
      </div>
    );
  const { operations, total, totalKopecks, pageSize } = query.data;
  const excluded = category === 'unclassified';
  return (
    <>
      <p className="caption">
        Операций: {total} · {formatRubExact(excluded ? -totalKopecks : totalKopecks)}
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Строка</th>
              <th>Дата</th>
              <th>Операция</th>
              <th>Артикул</th>
              <th className="num">Сумма</th>
            </tr>
          </thead>
          <tbody>
            {operations.map((operation) => (
              <tr key={operation.sourceRow}>
                <td className="source">№{operation.externalRowId ?? operation.sourceRow}</td>
                <td className="date">
                  {operation.occurredOn
                    ? formatDateRange(operation.occurredOn, operation.occurredOn)
                    : '—'}
                </td>
                <td className="operation">{operation.operation}</td>
                <td className="article">{operation.article ?? '—'}</td>
                <td className="num">
                  {formatRubExact(
                    excluded ? operation.forPayKopecks : operation.breakdown[category],
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total === 0 ? (
        <p className="caption">В этой статье нет операций.</p>
      ) : total > pageSize || offset > 0 ? (
        <div className="pager">
          <span>
            Операции {offset + 1}–{offset + operations.length} из {total}
          </span>
          <div className="actions">
            <Button
              variant="secondary"
              disabled={offset === 0 || query.isFetching}
              onClick={() => setOffset(Math.max(0, offset - pageSize))}
            >
              Назад
            </Button>
            <Button
              variant="secondary"
              disabled={offset + operations.length >= total || query.isFetching}
              onClick={() => setOffset(offset + pageSize)}
            >
              Далее
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function ExpenseDetails({
  reports,
  category,
  label,
}: {
  reports: ReportSummary[];
  category: ExpenseCategory;
  label: string;
}) {
  const [selectedId, setSelectedId] = useState('');
  const report = reports.find((item) => item.id === selectedId) ?? reports[0];
  if (!report) return null;
  return (
    <Details>
      <div className="section-head">
        <Dialog.Title>{label}</Dialog.Title>
        <Dialog.Close className="close" aria-label="Закрыть операции">
          <X size={18} />
        </Dialog.Close>
      </div>
      {reports.length > 1 ? (
        <SelectField
          label="Отчёт для проверки"
          value={report.id}
          onValueChange={setSelectedId}
          items={reports.map((item) => ({
            value: item.id,
            label: `№${item.externalReportId} · ${formatDateRange(item.periodStart, item.periodEnd)}`,
          }))}
        />
      ) : (
        <p className="caption">
          Отчёт №{report.externalReportId} · {formatDateRange(report.periodStart, report.periodEnd)}
        </p>
      )}
      {category === 'unclassified' && (
        <p className="caption">Эти суммы из колонки «К перечислению» не включены в выплату.</p>
      )}
      <OperationList key={report.id} reportId={report.id} category={category} />
    </Details>
  );
}

export function OverviewExpenses({
  reports,
  totals,
  onUpload,
}: {
  reports: ReportSummary[];
  totals: ReportTotals;
  onUpload?: () => void;
}) {
  const complete = totals.missingReports === 0;
  const entries = expenseCategories.flatMap(({ category, label }) => {
    const sources = reports.filter(
      (report) =>
        report.breakdown &&
        (report.breakdown[category] !== 0 ||
          (category === 'unclassified' && report.unclassifiedCount > 0)),
    );
    const amount = sources.reduce((sum, report) => sum + (report.breakdown?.[category] ?? 0), 0);
    return sources.length ? [{ category, label, amount, reports: sources }] : [];
  });
  const expenses = entries.filter((entry) => complete && entry.category !== 'unclassified');
  expenses.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
  const largest = Math.max(1, ...expenses.map((entry) => Math.abs(entry.amount)));
  const excluded = entries.find((entry) => entry.category === 'unclassified');
  if (excluded) expenses.push(excluded);
  return (
    <ExpensePanel className="panel" aria-labelledby="expenses-title">
      <div className="section-head">
        <h2 id="expenses-title">Структура удержаний</h2>
        <Hint label="Как рассчитаны удержания">
          Удержания за вычетом доплат. Комиссия и эквайринг — разница продаж и суммы к перечислению
          за товар. Отрицательные суммы увеличивают выплату.
        </Hint>
      </div>
      {!complete && onUpload && (
        <div className="empty-expenses">
          <span>Повторно загрузите отчёты без детализации</span>
          <Button variant="secondary" onClick={onUpload}>
            Загрузить XLSX
          </Button>
        </div>
      )}
      <div className="expenses">
        {expenses.map((entry) => {
          const outside = entry.category === 'unclassified';
          const amount = outside ? -entry.amount : entry.amount;
          const row = (
            <>
              <span className="expense-top">
                <span>
                  {outside ? `Вне расчёта · ${totals.unclassifiedCount} опер.` : entry.label}
                </span>
                <span
                  className={`expense-value${amount < 0 && !outside ? ' positive' : ''}`}
                  title={formatRubExact(amount)}
                >
                  {formatRub(amount)}
                  {onUpload && <CaretRight size={13} />}
                </span>
              </span>
              {!outside && (
                <span className="track">
                  <span
                    className="fill"
                    style={{ width: `${(Math.abs(entry.amount) / largest) * 100}%` }}
                  />
                </span>
              )}
            </>
          );
          if (!onUpload)
            return (
              <div key={entry.category} className="expense">
                {row}
              </div>
            );
          return (
            <Dialog.Root key={entry.category}>
              <Dialog.Trigger className={outside ? 'expense excluded' : 'expense'}>
                {row}
              </Dialog.Trigger>
              <Dialog.Portal>
                <Backdrop />
                <ExpenseDetails {...entry} />
              </Dialog.Portal>
            </Dialog.Root>
          );
        })}
        {complete && expenses.length === 0 && <p className="caption">Нет удержаний</p>}
      </div>
    </ExpensePanel>
  );
}
