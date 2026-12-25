import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Backdrop, Details, ExpensePanel } from './overview-expenses.styles';
import { CaretRight, X } from '@phosphor-icons/react';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { Button, Hint, LoadError, Skeleton } from '@/shared/ui';
import {
  useExpenseDetails,
  type Overview,
  type Period,
  type ExpenseCategory,
} from '../api/use-analytics';
import { expenseCategories, type ReportTotals } from '../model/overview';

type Selection = { shopId: string; period: Period; category: ExpenseCategory };
function OperationList({ shopId, period, category }: Selection) {
  const [offset, setOffset] = useState(0);
  const query = useExpenseDetails(shopId, period, category, offset);
  if (query.isPending)
    return (
      <Skeleton
        role="status"
        aria-label="Загружаем операции"
        style={{ height: 'min(52dvh, 360px)' }}
      />
    );
  if (query.isError) return <LoadError error={query.error} retry={() => void query.refetch()} />;
  const { operations, total, totalKopecks, pageSize, offset: displayedOffset } = query.data;
  const excluded = category === 'unclassified';
  return (
    <>
      <p className="caption">
        Операций: {total} · {formatRubExact(excluded ? -totalKopecks : totalKopecks)}
      </p>
      <div className="scroll" key={displayedOffset}>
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
              <tr key={operation.id}>
                <td className="source">№{operation.id}</td>
                <td className="date">
                  {operation.date ? formatDateRange(operation.date, operation.date) : '—'}
                </td>
                <td className="operation">{operation.operation}</td>
                <td className="article">{operation.article ?? '—'}</td>
                <td className="num">
                  {formatRubExact(excluded ? -operation.amount : operation.amount)}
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
            Операции {displayedOffset + 1}–{displayedOffset + operations.length} из {total}
          </span>
          <div className="actions">
            <Button
              variant="secondary"
              loading={query.isPlaceholderData && offset < displayedOffset}
              disabled={offset === 0 || query.isFetching}
              onClick={() => setOffset(Math.max(0, offset - pageSize))}
            >
              Назад
            </Button>
            <Button
              variant="secondary"
              loading={query.isPlaceholderData && offset > displayedOffset}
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

function ExpenseDetails({ shopId, period, category, label }: Selection & { label: string }) {
  return (
    <Details>
      <div className="section-head">
        <Dialog.Title>{label}</Dialog.Title>
        <Dialog.Close className="close" aria-label="Закрыть операции">
          <X size={18} />
        </Dialog.Close>
      </div>
      {category === 'unclassified' && (
        <p className="caption">Эти суммы из колонки «К перечислению» не включены в выплату.</p>
      )}
      <OperationList shopId={shopId} period={period} category={category} />
    </Details>
  );
}

export function OverviewExpenses({
  shopId,
  period,
  breakdown,
  totals,
}: {
  shopId: string;
  period: Period;
  breakdown: Overview['expenses'];
  totals: ReportTotals;
}) {
  const entries = expenseCategories
    .map((entry) => ({ ...entry, amount: breakdown[entry.category] }))
    .filter(
      (entry) =>
        entry.amount !== 0 || (entry.category === 'unclassified' && totals.unclassifiedCount > 0),
    );
  const expenses: typeof entries = entries.filter((entry) => entry.category !== 'unclassified');
  expenses.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
  const total = expenses.reduce((sum, entry) => sum + Math.abs(entry.amount), 0);
  const excluded = entries.find((entry) => entry.category === 'unclassified');
  if (excluded) expenses.push(excluded);
  return (
    <ExpensePanel className="panel" aria-labelledby="expenses-title">
      <div className="section-head">
        <h2 id="expenses-title">Расходы WB</h2>
        <Hint label="Как рассчитаны удержания">
          Удержания за вычетом доплат. Комиссия и эквайринг — разница продаж и суммы к перечислению
          за товар. Отрицательные суммы увеличивают выплату.
        </Hint>
        <span className="caption">{formatRub(totals.withheld)}</span>
      </div>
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
                  <CaretRight size={13} />
                </span>
              </span>
              {!outside && (
                <span className="track">
                  <span
                    className="fill"
                    style={{ width: `${(Math.abs(entry.amount) / total) * 100}%` }}
                  />
                </span>
              )}
            </>
          );
          return (
            <Dialog.Root key={entry.category}>
              <Dialog.Trigger className={outside ? 'expense excluded' : 'expense'}>
                {row}
              </Dialog.Trigger>
              <Dialog.Portal>
                <Backdrop />
                <ExpenseDetails shopId={shopId} period={period} {...entry} />
              </Dialog.Portal>
            </Dialog.Root>
          );
        })}
        {expenses.length === 0 && <p className="caption">Нет удержаний</p>}
      </div>
      {totals.tax !== undefined && (
        <div className="expense">
          <div className="expense-top">
            <span>Налог вне удержаний WB</span>
            <strong>{totals.tax === null ? '—' : formatRubExact(totals.tax)}</strong>
          </div>
        </div>
      )}
    </ExpensePanel>
  );
}
