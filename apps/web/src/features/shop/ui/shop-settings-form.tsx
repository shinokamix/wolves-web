import React, { useState } from 'react';
import { Form } from '@base-ui/react/form';
import styled from '@emotion/styled';
import { CheckCircle } from '@phosphor-icons/react';
import { Button, Card, TextField } from '@/shared/ui';
import { useSaveShopMutation, type ShopDto } from '../api/use-shop';

export interface ShopSettingsFormProps {
  shop: ShopDto | null;
  title?: string;
  description?: string;
  submitLabel?: string;
}

const Wrapper = styled(Card)`
  max-width: 520px;
  padding: clamp(16px, 3vw, 24px);

  h1 {
    margin: 0 0 6px;
    font-size: 22px;
    font-weight: 600;
  }

  .desc {
    margin: 0 0 24px;
    font-size: 13px;
    color: var(--muted);
  }

  form {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .alert {
    padding: 10px 12px;
    border-radius: var(--radius);
    background: var(--danger-bg);
    color: var(--danger);
    font-size: 13px;
  }

  .footer {
    padding-top: 4px;
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .saved {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--positive);
  }
`;

export function ShopSettingsForm({
  shop,
  title = 'Магазин Wildberries',
  description = 'Это название отображается в меню и над отчётами.',
  submitLabel = 'Сохранить',
}: ShopSettingsFormProps) {
  const saveShop = useSaveShopMutation();
  const [draft, setDraft] = useState<string | null>(null);
  const name = draft ?? shop?.name ?? '';
  const unchanged = Boolean(shop && name.trim() === shop.name);

  return (
    <Wrapper>
      <h1>{title}</h1>
      <p className="desc">{description}</p>

      <Form
        onFormSubmit={() => {
          if (!unchanged)
            saveShop.mutate({ name: name.trim() }, { onSuccess: () => setDraft(null) });
        }}
      >
        {saveShop.isError ? (
          <div className="alert" role="alert">
            {saveShop.error.message}
          </div>
        ) : null}

        <TextField
          name="name"
          label="Название магазина"
          placeholder="Например, Nordic Basic WB"
          value={name}
          disabled={saveShop.isPending}
          validate={(value) =>
            typeof value === 'string' && value.trim().length > 0
              ? null
              : 'Укажите название магазина'
          }
          onChange={(event) => {
            setDraft(event.target.value);
            if (!saveShop.isIdle) saveShop.reset();
          }}
        />

        <div className="footer">
          <Button type="submit" disabled={saveShop.isPending || unchanged}>
            {saveShop.isPending ? 'Сохраняем…' : submitLabel}
          </Button>
          {saveShop.isSuccess ? (
            <span className="saved" role="status">
              <CheckCircle size={16} weight="duotone" />
              Сохранено
            </span>
          ) : null}
        </div>
      </Form>
    </Wrapper>
  );
}
