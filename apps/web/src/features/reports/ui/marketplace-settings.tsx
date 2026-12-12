import React, { useState } from 'react';
import { Form } from '@base-ui/react/form';
import styled from '@emotion/styled';
import { Button, Card, TextField } from '@/shared/ui';
import { useMarketplaces, useSaveMarketplace } from '../api/use-marketplaces';
import {
  additionalMarketplaces,
  marketplaceNames,
  type AddedMarketplace,
} from '../model/marketplaces';

const Panel = styled(Card)`
  max-width: 520px;
  padding: clamp(16px, 3vw, 24px);
  h2,
  h3,
  p {
    margin: 0;
  }
  h2 {
    font-size: 17px;
  }
  h3 {
    font-size: 14px;
  }
  p {
    color: var(--muted);
    font-size: 13px;
  }
  [role='alert'] {
    color: var(--danger);
  }
  .platform {
    display: grid;
    gap: 8px;
    padding: 14px 0;
    border-top: 1px solid var(--border);
  }
  .platform:first-of-type {
    margin-top: 12px;
  }
  .platform:last-child {
    padding-bottom: 0;
  }
  .platform-header,
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .platform-header {
    justify-content: space-between;
  }
  form {
    display: grid;
    gap: 4px;
    padding-top: 8px;
  }
`;

function MarketplaceSettingsRow({
  marketplace,
  saved,
}: {
  marketplace: AddedMarketplace['marketplace'];
  saved?: AddedMarketplace;
}) {
  const save = useSaveMarketplace(marketplace);
  const [editing, setEditing] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [apiKey, setApiKey] = useState('');

  return (
    <div className="platform">
      <div className="platform-header">
        <h3>{marketplaceNames[marketplace]}</h3>
        {!saved && (
          <Button
            variant="secondary"
            disabled={save.isPending}
            onClick={() => save.mutate(undefined)}
          >
            Добавить
          </Button>
        )}
      </div>
      {saved && <p>{saved.accountId ? `XLSX и API · ID ${saved.accountId}` : 'Загрузка XLSX'}</p>}
      {saved && marketplace !== 'megamarket' && !editing && (
        <div className="actions">
          <Button
            variant="secondary"
            disabled={save.isPending}
            onClick={() => {
              save.reset();
              setAccountId(saved.accountId ?? '');
              setEditing(true);
            }}
          >
            {saved.accountId ? 'Заменить API-ключ' : 'Подключить API'}
          </Button>
          {saved.accountId && (
            <Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate(null)}>
              Отключить API
            </Button>
          )}
        </div>
      )}
      {editing && (
        <Form
          onFormSubmit={() =>
            save.mutate(
              { accountId: accountId.trim(), apiKey: apiKey.trim() },
              {
                onSuccess: () => {
                  setEditing(false);
                  setApiKey('');
                  save.reset();
                },
              },
            )
          }
        >
          <TextField
            name="accountId"
            label={marketplace === 'ozon' ? 'Client ID' : 'ID кабинета (businessId)'}
            value={accountId}
            required
            pattern="[1-9][0-9]{0,14}"
            inputMode="numeric"
            disabled={save.isPending}
            onChange={(event) => setAccountId(event.currentTarget.value)}
          />
          <TextField
            name="apiKey"
            label="API-ключ"
            hint="Используйте ключ с доступом к финансовым отчётам."
            type="password"
            value={apiKey}
            autoComplete="new-password"
            required
            disabled={save.isPending}
            onChange={(event) => setApiKey(event.currentTarget.value)}
          />
          <div className="actions">
            <Button type="submit" disabled={save.isPending}>
              Сохранить ключ
            </Button>
            <Button
              variant="secondary"
              disabled={save.isPending}
              onClick={() => {
                setApiKey('');
                setEditing(false);
                save.reset();
              }}
            >
              Отмена
            </Button>
          </div>
        </Form>
      )}
      {save.isError && <p role="alert">{save.error.message}</p>}
    </div>
  );
}

export function MarketplaceSettings() {
  const query = useMarketplaces(true);
  return (
    <Panel>
      <h2>Маркетплейсы</h2>
      {query.isPending && <p role="status">Загружаем площадки…</p>}
      {query.isError && (
        <div className="actions">
          <p role="alert">{query.error.message}</p>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {query.data &&
        additionalMarketplaces.map((marketplace) => (
          <MarketplaceSettingsRow
            key={marketplace}
            marketplace={marketplace}
            saved={query.data.find((item) => item.marketplace === marketplace)}
          />
        ))}
    </Panel>
  );
}
