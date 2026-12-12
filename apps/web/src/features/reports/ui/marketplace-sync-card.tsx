import React, { useState } from 'react';
import { Form } from '@base-ui/react/form';
import styled from '@emotion/styled';
import { Button, Card, TextField } from '@/shared/ui';
import { formatDateRange } from '@/shared/lib/format';
import { useMarketplaceSync } from '../api/use-marketplaces';
import {
  marketplaceNames,
  type AddedMarketplace,
  type ApiMarketplace,
} from '../model/marketplaces';

const Panel = styled(Card)`
  padding: 18px;
  h2 {
    margin: 0 0 12px;
  }
  form {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px;
  }
  form button {
    margin-top: 21px;
  }
  .status {
    font-size: 13px;
    color: var(--muted);
    margin: 0;
  }
  [role='alert'] {
    font-size: 13px;
    color: var(--danger);
  }
`;

export function MarketplaceSyncCard({
  marketplace,
  pendingPeriod,
}: {
  marketplace: ApiMarketplace;
  pendingPeriod: AddedMarketplace['pendingPeriod'];
}) {
  const sync = useMarketplaceSync(marketplace);
  const oneDay = marketplace === 'ozon';
  const today = new Date().toISOString().slice(0, 10);
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  return (
    <Panel>
      <h2>Отчёты из {marketplaceNames[marketplace]}</h2>
      {pendingPeriod ? (
        <div>
          <p className="status" role="status">
            Отчёт за {formatDateRange(pendingPeriod.dateFrom, pendingPeriod.dateTo)} готовится.
          </p>
          <Button
            variant="secondary"
            disabled={sync.isPending}
            onClick={() => sync.mutate(pendingPeriod)}
          >
            Проверить готовность
          </Button>
        </div>
      ) : (
        <Form onFormSubmit={() => sync.mutate({ dateFrom, dateTo: oneDay ? dateFrom : dateTo })}>
          <TextField
            name="dateFrom"
            label={oneDay ? 'Дата отчёта' : 'Начало периода'}
            type="date"
            value={dateFrom}
            max={today}
            required
            disabled={sync.isPending}
            onChange={(event) => setDateFrom(event.currentTarget.value)}
          />
          {!oneDay && (
            <TextField
              name="dateTo"
              label="Конец периода"
              type="date"
              value={dateTo}
              min={dateFrom}
              max={today}
              required
              disabled={sync.isPending}
              onChange={(event) => setDateTo(event.currentTarget.value)}
            />
          )}
          <Button type="submit" variant="secondary" disabled={sync.isPending}>
            Получить отчёт
          </Button>
        </Form>
      )}
      {sync.isPending && (
        <p className="status" role="status">
          Запрашиваем отчёт…
        </p>
      )}
      {sync.isError && <p role="alert">{sync.error.message}</p>}
      {sync.data?.status === 'completed' && (
        <p className="status" role="status">
          {sync.data.imported
            ? `Дней с операциями: ${sync.data.imported}`
            : 'За период нет операций.'}
        </p>
      )}
    </Panel>
  );
}
