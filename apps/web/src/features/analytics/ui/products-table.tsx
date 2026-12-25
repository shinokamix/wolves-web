import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { Drawer } from '@base-ui/react/drawer';
import { Input } from '@base-ui/react/input';
import { ArrowClockwise, ArrowDown, ArrowUp, MagnifyingGlass, X } from '@phosphor-icons/react';
import { Button, LoadError, Skeleton } from '@/shared/ui';
import { useIsMobile } from '@/shared/lib/use-is-mobile';
import { SessionExpired } from '@/shared/lib/request-error';
import { formatMargin, formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { useCosts, useProducts, useSaveCost, type Cost, type Product } from '../api/use-analytics';
import { AnalyticsHeader } from './analytics-header';
import { Products, Sheet, SheetBackdrop, SheetViewport } from './products-table.styles';

const columns = [
  ['sales', 'Продажи'],
  ['expenses', 'Расходы WB'],
  ['payout', 'К выплате'],
  ['unitCost', 'Себестоимость, ₽/шт.'],
  ['profit', 'Прибыль'],
] as const;
type Column = (typeof columns)[number][0];
const mobileColumns = columns.filter(([key]) => key === 'sales' || key === 'profit');

const filters = [
  [undefined, 'Все'],
  ['missing', 'Без себестоимости'],
  ['loss', 'Убыточные'],
] as const;
const rubles = (value: number) => (value % 100 ? formatRubExact(value) : formatRub(value));

type Edit = Cost & { error?: Error };

function CostInput({
  article,
  cost,
  edit,
  save,
  discard,
}: {
  article: string;
  cost: number | null;
  edit?: Edit;
  save: (cost: Cost) => void;
  discard: () => void;
}) {
  const pending = !!edit && !edit.error;
  const displayed = edit ? edit.unitCost : cost;
  const input = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const original = displayed === null ? '' : String(displayed / 100).replace('.', ',');

  useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);

  function commit(value: string) {
    const text = value.replace(/\s/g, '').replace(',', '.');
    const unitCost = text ? Math.round(Number(text) * 100) : null;
    if (unitCost !== null && (!/^\d+(\.\d{1,2})?$/.test(text) || unitCost > 2147483647)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setDraft(null);
    if (cost === unitCost) {
      if (edit) discard();
    } else if (!edit || edit.unitCost !== unitCost) save({ article, unitCost });
  }
  return (
    <>
      <Input
        ref={input}
        className="cost"
        aria-label={`Себестоимость ${article}, ₽ за штуку`}
        aria-invalid={invalid || !!edit?.error}
        aria-busy={pending}
        inputMode="decimal"
        placeholder={edit && displayed === null ? 'Очистить' : 'Добавить'}
        disabled={pending}
        value={draft ?? (displayed === null ? '' : rubles(displayed))}
        onFocus={() => {
          setEditing(true);
          setDraft(draft ?? original);
        }}
        onChange={(event) => {
          setInvalid(false);
          setDraft(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            cancelled.current = true;
            if (edit) discard();
            setDraft(null);
            setInvalid(false);
          }
          if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
        }}
        onBlur={(event) => {
          setEditing(false);
          if (!cancelled.current) commit(event.currentTarget.value);
          cancelled.current = false;
        }}
      />
      {pending && <small role="status">{navigator.onLine ? 'Сохранение…' : 'Ждём сеть…'}</small>}
      {edit?.error && !invalid && (draft === null || draft === original) && (
        <div className="cost-error" role="alert" title={edit.error.message}>
          {edit.error instanceof SessionExpired ? (
            <Link to="/login">Войти снова</Link>
          ) : (
            <>
              Не сохранено
              <Button
                variant="ghost"
                aria-label="Повторить"
                title="Повторить сохранение"
                onClick={() => save(edit)}
              >
                <ArrowClockwise size={14} />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            aria-label="Отменить"
            title="Отменить изменение"
            onClick={discard}
          >
            <X size={14} />
          </Button>
        </div>
      )}
      {invalid && <small role="alert">От 0 до 21 474 836,47 ₽</small>}
    </>
  );
}

type Filter = (typeof filters)[number][0];
type Sort = { key: Column; asc: boolean };

function productRow(product: Product, unitCost: number | null) {
  const profit =
    product.profit !== undefined
      ? product.profit
      : unitCost === null
        ? null
        : product.payout - unitCost * product.quantity;
  return { ...product, unitCost, profit };
}
type Row = ReturnType<typeof productRow>;

function profitClass(profit: number | null) {
  if (!profit) return undefined;
  return profit < 0 ? 'loss' : 'gain';
}

function getProductRows(products: Row[], search: string, filter: Filter, sort: Sort) {
  const term = search.trim().toLowerCase();
  const rows = products
    .filter((row) => row.article.toLowerCase().includes(term))
    .filter((row) => {
      if (filter === 'missing') return row.unitCost === null;
      if (filter === 'loss') return row.profit !== null && row.profit < 0;
      return true;
    });
  rows.sort((a, b) => {
    const x = a[sort.key],
      y = b[sort.key];
    if (x === y) return b.sales - a.sales || a.article.localeCompare(b.article, 'ru');
    if (x === null) return 1;
    if (y === null) return -1;
    return sort.asc ? x - y : y - x;
  });
  return rows;
}

export function ProductsTable({ shopId }: { shopId: string }) {
  const { period = '7d', filter } = useSearch({ from: '/_workspace/products' });
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>({ key: 'sales', asc: false });
  const products = useProducts(shopId, period);
  const costs = useCosts(shopId);
  const loadError = products.error ?? costs.error;
  const data = products.data;
  const taxed = data?.rows.some((row) => row.tax !== undefined);
  const mobile = useIsMobile();
  const [drawer] = useState(() => Drawer.createHandle<string>());
  const visibleColumns = mobile ? mobileColumns : columns;
  const allRows = (data?.rows ?? []).map((row) =>
    productRow(row, costs.data?.get(row.article) ?? null),
  );
  const rows = getProductRows(allRows, search, filter, sort);
  const loading = products.isPending || costs.isPending;
  const mutation = useSaveCost(shopId);
  const [edits, setEdits] = useState<Edit[]>([]);
  function discard(article: string) {
    setEdits((previous) => previous.filter((edit) => edit.article !== article));
  }
  async function save({ article, unitCost }: Cost) {
    const cost = { article, unitCost };
    setEdits((previous) => [...previous.filter((edit) => edit.article !== article), cost]);
    try {
      await mutation.mutateAsync(cost);
      discard(article);
    } catch (reason) {
      const error =
        reason instanceof Error ? reason : new Error('Не удалось сохранить себестоимость.');
      setEdits((previous) =>
        previous.map((edit) => (edit.article === article ? { ...cost, error } : edit)),
      );
    }
  }
  function costInput(row: Row) {
    return (
      <CostInput
        edit={edits.find((edit) => edit.article === row.article)}
        save={(cost) => void save(cost)}
        discard={() => discard(row.article)}
        article={row.article}
        cost={row.unitCost}
      />
    );
  }

  return (
    <Products>
      <AnalyticsHeader
        title="Товары"
        range={
          products.isPlaceholderData ? 'Обновляем…' : data && formatDateRange(data.from, data.to)
        }
        period={period}
        setPeriod={(next) =>
          void navigate({
            to: '/products',
            search: { period: next, filter },
            replace: true,
          })
        }
      />
      <div className="controls">
        <div className="search">
          <MagnifyingGlass size={16} aria-hidden />
          <Input
            type="search"
            aria-label="Поиск по артикулу"
            placeholder="Поиск по артикулу"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </div>
        <div className="filters" role="group" aria-label="Фильтр товаров">
          {filters.map(([option, label]) => (
            <Button
              key={label}
              variant="ghost"
              aria-pressed={option === filter}
              onClick={() =>
                void navigate({
                  to: '/products',
                  search: { period, filter: option },
                  replace: true,
                })
              }
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      {edits.map(
        (edit) =>
          edit.error &&
          !rows.some((row) => row.article === edit.article) && (
            <div className="error-box" key={edit.article}>
              {edit.article}
              <LoadError error={edit.error} retry={() => void save(edit)} />
              <Button variant="ghost" onClick={() => discard(edit.article)}>
                Отменить
              </Button>
            </div>
          ),
      )}
      {loadError ? (
        <LoadError
          error={loadError}
          retry={() => {
            if (products.error) void products.refetch();
            if (costs.error) void costs.refetch();
          }}
        />
      ) : (
        <>
          <div className="scroll">
            <table
              aria-label="Показатели товаров"
              aria-busy={loading || products.isPlaceholderData}
            >
              <thead>
                <tr>
                  <th scope="col">Товар</th>
                  {visibleColumns.map(([key, label]) => (
                    <th
                      scope="col"
                      key={key}
                      aria-sort={
                        sort.key !== key ? undefined : sort.asc ? 'ascending' : 'descending'
                      }
                    >
                      <Button
                        variant="ghost"
                        onClick={() => setSort({ key, asc: sort.key === key && !sort.asc })}
                      >
                        {sort.key === key && sort.asc ? (
                          <ArrowUp aria-hidden />
                        ) : (
                          <ArrowDown aria-hidden />
                        )}
                        {key === 'profit' && taxed && !mobile ? 'Чистая прибыль' : label}
                      </Button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 8 }, (_, i) => (
                    <tr key={i} aria-hidden="true" className="skeleton">
                      <th>
                        <Skeleton />
                      </th>
                      {visibleColumns.map(([key]) => (
                        <td key={key}>
                          <Skeleton />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : !rows.length ? (
                  <tr>
                    <td className="empty" colSpan={visibleColumns.length + 1}>
                      <span role="status">
                        {data?.rows.length
                          ? filter === 'missing' && !search.trim()
                            ? 'Себестоимость заполнена для всех товаров.'
                            : 'По этим условиям товаров нет.'
                          : 'За этот период нет операций с артикулом.'}
                      </span>
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.article}>
                      <th scope="row">
                        {mobile ? (
                          <Drawer.Trigger
                            className="product-trigger"
                            handle={drawer}
                            payload={row.article}
                          >
                            {row.article}
                          </Drawer.Trigger>
                        ) : (
                          row.article
                        )}
                      </th>
                      <td>
                        {rubles(row.sales)}
                        <small>{row.quantity} шт.</small>
                      </td>
                      {!mobile && (
                        <>
                          <td>{rubles(row.expenses)}</td>
                          <td>{rubles(row.payout)}</td>
                          <td>{costInput(row)}</td>
                        </>
                      )}
                      <td className={profitClass(row.profit)}>
                        {row.profit === null ? '—' : rubles(row.profit)}
                        {row.margin !== undefined && (
                          <small>Маржа {formatMargin(row.margin)}</small>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {mobile && data && (
            <Drawer.Root handle={drawer}>
              {({ payload }) => {
                const row = allRows.find((item) => item.article === payload);
                if (!row) return null;
                return (
                  <Drawer.Portal>
                    <SheetBackdrop />
                    <Drawer.VirtualKeyboardProvider>
                      <SheetViewport>
                        <Sheet>
                          <header>
                            <Drawer.Title>{row.article}</Drawer.Title>
                            <Drawer.Description>
                              {formatDateRange(data.from, data.to)}
                            </Drawer.Description>
                            <Drawer.Close aria-label="Закрыть">
                              <X size={18} />
                            </Drawer.Close>
                          </header>
                          <Drawer.Content>
                            <dl>
                              <div>
                                <dt>Продажи</dt>
                                <dd>{rubles(row.sales)}</dd>
                              </div>
                              <div>
                                <dt>Продано</dt>
                                <dd>{row.quantity} шт.</dd>
                              </div>
                              <div>
                                <dt>Расходы WB</dt>
                                <dd>{rubles(row.expenses)}</dd>
                              </div>
                              <div>
                                <dt>К выплате</dt>
                                <dd>{rubles(row.payout)}</dd>
                              </div>
                              {row.tax !== undefined && (
                                <>
                                  <div>
                                    <dt>Налог</dt>
                                    <dd>{row.tax === null ? '—' : rubles(row.tax)}</dd>
                                  </div>
                                  <div>
                                    <dt>Маржа</dt>
                                    <dd>{formatMargin(row.margin)}</dd>
                                  </div>
                                </>
                              )}
                            </dl>
                            <div className="price">
                              <span>Себестоимость за шт.</span>
                              {costInput(row)}
                            </div>
                            <div className="total">
                              {taxed ? 'Чистая прибыль' : 'Прибыль'}
                              <strong className={profitClass(row.profit)}>
                                {row.profit === null ? '—' : rubles(row.profit)}
                              </strong>
                            </div>
                          </Drawer.Content>
                        </Sheet>
                      </SheetViewport>
                    </Drawer.VirtualKeyboardProvider>
                  </Drawer.Portal>
                );
              }}
            </Drawer.Root>
          )}
          <p className="caption note">
            Продажи указаны за вычетом возвратов.{' '}
            {taxed
              ? 'Чистая прибыль учитывает налог по каждому товару отдельно. Итог магазина может отличаться.'
              : 'Прибыль рассчитана до налогов и общих расходов магазина.'}{' '}
            Себестоимость за штуку применяется ко всем периодам.
          </p>
        </>
      )}
    </Products>
  );
}
