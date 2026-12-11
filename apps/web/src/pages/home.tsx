import React from 'react';
import styled from '@emotion/styled';
import { ShieldCheck } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/shared/ui';

const GuestPage = styled.div`
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;

  section {
    width: 100%;
    max-width: 460px;
    padding: 28px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 20px;
    font-size: 14px;
    font-weight: 600;
  }

  .brand-mark {
    width: 24px;
    height: 24px;
    border-radius: var(--radius);
    background: var(--text);
    color: var(--surface);
    display: grid;
    place-items: center;
    font-size: 12px;
  }

  h1 {
    margin: 0 0 8px;
    font-size: 22px;
    line-height: 1.3;
  }

  p {
    margin: 0 0 22px;
    color: var(--muted);
  }

  .row {
    display: flex;
    gap: 10px;
  }

  .trust {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid var(--border);
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--muted);
  }
`;

export default function HomePage() {
  return (
    <GuestPage>
      <section>
        <div className="brand">
          <span className="brand-mark">W</span>
          <span>wolves-web</span>
        </div>
        <h1>
          Сколько Wildberries
          <br />
          оставил с продаж
        </h1>
        <p>
          Загрузите детализацию отчёта реализации. Покажем продажи, удержания площадки и сумму к
          выплате по каждой неделе.
        </p>
        <div className="row">
          <Button render={<Link to="/register" />} nativeButton={false}>
            Создать аккаунт
          </Button>
          <Button variant="secondary" render={<Link to="/login" />} nativeButton={false}>
            Войти
          </Button>
        </div>
        <div className="trust">
          <ShieldCheck size={16} weight="duotone" color="var(--positive)" />
          <span>Только чтение · без телефона и привязки карты</span>
        </div>
      </section>
    </GuestPage>
  );
}
