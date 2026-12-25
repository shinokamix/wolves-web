import React, { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Input } from '@base-ui/react/input';
import { ArrowDown, ArrowUp, MagnifyingGlass } from '@phosphor-icons/react';
import { Button } from '@/shared/ui';
import { formatDateRange, formatRub, formatRubExact } from '@/shared/lib/format';
import { useCosts, useProducts, useSaveCost, type Product } from '../api/use-analytics';
import { AnalyticsHeader } from './analytics-header';
import { Products } from './products-table.styles';

const columns = [
  ['sales', 'Продажи'],
  ['expenses', 'Расходы WB'],
  ['payout', 'К выплате'],
  ['unitCost', 'Себестоимость, ₽/шт.'],
  ['profit', 'Прибыль'],
] as const;
type Column = (typeof columns)[number][0];
const filters = [
  [undefined, 'Все'],
  ['missing', 'Без себестоимости'],
  ['loss', 'Убыточные'],
] as const;
const rubles = (value: number) => (value % 100 ? formatRubExact(value) : formatRub(value));

function CostInput({
  shopId,
  article,
  cost,
  onSaved,
}: {
  shopId: string;
  article: string;
  cost: number | null;
  onSaved: (article: string, failed: boolean) => void;
}) {
  const save = useSaveCost(shopId, onSaved);
  const input = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const original = cost === null ? '' : String(cost / 100).replace('.', ',');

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
    if (cost === unitCost) setDraft(null);
    else save.mutate({ article, unitCost }, { onSettled: () => setDraft(null) });
  }
  return (
    <>
      <Input
        ref={input}
        className="cost"
        aria-label={`Себестоимость ${article}, ₽ за штуку`}
        aria-invalid={invalid}
        aria-busy={save.isPending}
        inputMode="decimal"
        placeholder="Добавить"
        disabled={save.isPending}
        value={draft ?? (cost === null ? '' : rubles(cost))}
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
      {invalid && <small role="alert">От 0 до 21 474 836,47 ₽</small>}
    </>
  );
}

type Filter = (typeof filters)[number][0];
type Sort = { key: Column; asc: boolean };

function getProductRows(
  products: Product[],
  costs: Map<string, number | null> | undefined,
  search: string,
  filter: Filter,
  sort: Sort,
) {
  const term = search.trim().toLowerCase();
  const rows = products
    .filter((row) => row.article.toLowerCase().includes(term))
    .map((row) => {
      const unitCost = costs?.get(row.article) ?? null;
      const profit = unitCost === null ? null : row.payout - unitCost * row.quantity;
      return { ...row, unitCost, profit };
    })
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
  const error = products.error ?? costs.error;
  const data = products.data;
  const rows = getProductRows(data?.rows ?? [], costs.data, search, filter, sort);
  const loading = products.isPending || costs.isPending;
  const [failed, setFailed] = useState<string[]>([]);
  function onSaved(article: string, hasError: boolean) {
    setFailed((previous) => {
      const remaining = previous.filter((item) => item !== article);
      return hasError ? [...remaining, article] : remaining;
    });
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
      {failed.length > 0 && (
        <div className="error-box" role="alert">
          Не удалось сохранить себестоимость для {failed.join(', ')}.
          <Button variant="ghost" onClick={() => setFailed([])}>
            Закрыть
          </Button>
        </div>
      )}
      {error ? (
        <div className="error-box" role="alert">
          {error.message}
          <Button
            variant="secondary"
            onClick={() => {
              if (products.error) void products.refetch();
              if (costs.error) void costs.refetch();
            }}
          >
            Повторить
          </Button>
        </div>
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
                  {columns.map(([key, label]) => (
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
                        {label}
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
                        <span />
                      </th>
                      {columns.map(([key]) => (
                        <td key={key}>
                          <span />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : !rows.length ? (
                  <tr>
                    <td className="empty" colSpan={columns.length + 1}>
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
                      <th scope="row">{row.article}</th>
                      <td>
                        {rubles(row.sales)}
                        <small>{row.quantity} шт.</small>
                      </td>
                      <td>{rubles(row.expenses)}</td>
                      <td>{rubles(row.payout)}</td>
                      <td>
                        <CostInput
                          onSaved={onSaved}
                          shopId={shopId}
                          article={row.article}
                          cost={row.unitCost}
                        />
                      </td>
                      <td
                        className={
                          row.profit === null || row.profit === 0
                            ? undefined
                            : row.profit < 0
                              ? 'loss'
                              : 'gain'
                        }
                      >
                        {row.profit === null ? '—' : rubles(row.profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="caption note">
            Продажи указаны за вычетом возвратов. Прибыль рассчитана до налогов и общих расходов
            магазина. Себестоимость за штуку применяется ко всем периодам.
          </p>
        </>
      )}
    </Products>
  );
}
