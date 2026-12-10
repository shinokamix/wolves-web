import React, { useEffect, useState } from 'react';
import { Form } from '@base-ui/react/form';
import styled from '@emotion/styled';
import { CheckCircle } from '@phosphor-icons/react';
import { Button, TextField } from '@/shared/ui';
import { useSaveShopMutation, type ShopDto } from '../api/use-shop';

export interface ShopSettingsFormProps {
  shop: ShopDto | null;
  title?: string;
  description?: string;
  submitLabel?: string;
}

const Wrapper = styled.section`
  max-width: 520px;

  h2 {
    margin: 0 0 6px;
    font-size: 18px;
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
    gap: 18px;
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
  description = 'Название магазина.',
  submitLabel = 'Сохранить',
}: ShopSettingsFormProps) {
  const saveShop = useSaveShopMutation();
  const [name, setName] = useState(shop?.name ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!shop) {
      return;
    }
    setName(shop.name);
  }, [shop]);

  const handleSubmit = async () => {
    setFormError(null);
    setSaved(false);
    try {
      await saveShop.mutateAsync({ name: name.trim() });
      setSaved(true);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Не удалось сохранить магазин');
    }
  };

  return (
    <Wrapper>
      <h2>{title}</h2>
      <p className="desc">{description}</p>

      <Form
        onFormSubmit={() => {
          void handleSubmit();
        }}
      >
        {formError ? (
          <div className="alert" role="alert">
            {formError}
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
            setName(event.target.value);
            setSaved(false);
          }}
        />

        <div className="footer">
          <Button type="submit" disabled={saveShop.isPending}>
            {saveShop.isPending ? 'Сохраняем…' : submitLabel}
          </Button>
          {saved ? (
            <span className="saved">
              <CheckCircle size={16} weight="duotone" />
              Сохранено
            </span>
          ) : null}
        </div>
      </Form>
    </Wrapper>
  );
}
