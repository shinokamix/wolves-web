import React, { useState } from 'react';
import styled from '@emotion/styled';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import type { paths } from '@/shared/api/schema';
import { Button, LoadError, SelectField, Skeleton, TextField } from '@/shared/ui';

type Settings = paths['/api/analytics/tax']['put']['requestBody']['content']['application/json'];
const modes = [
  { value: 'none', label: 'Без налога' },
  { value: 'income', label: 'УСН Доходы' },
  { value: 'income-expenses', label: 'УСН Доходы − расходы' },
] as const;
const vats = [
  { value: '0', label: 'Нет' },
  { value: '5', label: '5%' },
  { value: '7', label: '7%' },
];
const Form = styled.form`
  display: grid;
  gap: 14px;
  margin-top: 18px;
  .choice {
    display: grid;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    min-width: 0;
  }
  [role='alert'] {
    color: var(--danger);
  }
  button[type='submit'] {
    justify-self: start;
  }
`;

export function TaxPreferences({ shopId }: { shopId: string }) {
  const client = useQueryClient();
  const queryKey = ['tax', shopId];
  const query = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const { data } = await api.GET('/api/analytics/tax', { signal });
      if (!data) throw new Error('Не удалось загрузить режим налогообложения');
      return data;
    },
  });
  const [mode, setMode] = useState<Settings['mode']>();
  const [vat, setVat] = useState<Settings['vat']>();
  const [rate, setRate] = useState<string>();
  const save = useMutation({
    mutationFn: async (body: Settings) => {
      const { data } = await api.PUT('/api/analytics/tax', { body });
      if (!data) throw new Error('Не удалось сохранить настройки');
      return data;
    },
    onSuccess: async (data) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, data);
      await Promise.all(
        ['overview', 'products'].map((key) =>
          client.invalidateQueries({ queryKey: [key, shopId] }),
        ),
      );
    },
  });
  if (query.isPending)
    return <Skeleton aria-label="Загружаем налоговые настройки" style={{ height: 96 }} />;
  if (query.isError) return <LoadError error={query.error} retry={() => void query.refetch()} />;
  const selected = mode ?? query.data.mode;
  const text = rate ?? String(query.data.rate);
  const valid =
    selected === 'none' ||
    (/^\d+([.,]\d{1,2})?$/.test(text) && Number(text.replace(',', '.')) <= 100);
  const currentVat = vat ?? query.data.vat;
  return (
    <section>
      <h2>Налоги</h2>
      <p className="sub">Управленческий расчёт по отчётам WB для всех периодов магазина.</p>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          if (valid && !save.isPending)
            save.mutate({
              mode: selected,
              rate: selected === 'none' ? 0 : Number(text.replace(',', '.')),
              vat: currentVat,
            });
        }}
      >
        <div className="choice">
          Режим
          <SelectField
            label="Режим"
            value={selected}
            items={modes}
            onValueChange={(value) => {
              if (save.isPending) return;
              const next = modes.find((item) => item.value === value)?.value;
              if (!next || next === selected) return;
              setMode(next);
              setRate(next === 'income' ? '6' : '15');
              save.reset();
            }}
          />
        </div>
        {selected !== 'none' && (
          <TextField
            name="rate"
            label="Ставка УСН, %"
            disabled={save.isPending}
            inputMode="decimal"
            value={text}
            onChange={(event) => {
              setRate(event.currentTarget.value);
              save.reset();
            }}
            aria-invalid={!valid}
          />
        )}
        {!valid && <span role="alert">Введите ставку от 0 до 100 с точностью до сотых.</span>}
        <div className="choice">
          НДС
          <SelectField
            label="НДС"
            value={String(currentVat)}
            items={vats}
            onValueChange={(value) => {
              if (save.isPending) return;
              setVat(value === '5' ? 5 : value === '7' ? 7 : 0);
              save.reset();
            }}
          />
        </div>
        <Button type="submit" disabled={!valid} loading={save.isPending}>
          Сохранить
        </Button>
        {save.isSuccess && <span role="status">Настройки сохранены.</span>}
        {save.isError && <span role="alert">{save.error.message}</span>}
      </Form>
    </section>
  );
}
