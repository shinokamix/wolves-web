import React from 'react';
import styled from '@emotion/styled';
import { Link } from '@tanstack/react-router';
import { ArrowLeft } from '@phosphor-icons/react';
import { OverviewDemo } from '@/features/reports';
import { BrandMark, Button } from '@/shared/ui';

const Demo = styled.main`
  width: min(94%, 1260px);
  margin: 0 auto 48px;
  nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-block: 20px;
  }
  nav > a:first-of-type {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--text);
    text-decoration: none;
  }
  h1 {
    margin: 32px 0 8px;
    font-weight: 500;
    font-size: clamp(32px, 4vw, 56px);
    line-height: 1.08;
    letter-spacing: -0.045em;
  }
  > p {
    margin: 0 0 28px;
    color: var(--muted);
    font-size: 16px;
  }
`;

export default function DemoPage() {
  return (
    <Demo>
      <nav>
        <Link to="/">
          <ArrowLeft size={16} /> <BrandMark />
        </Link>
        <Button nativeButton={false} render={<Link to="/register" />}>
          Начать бесплатно
        </Button>
      </nav>
      <h1>Сравните выплаты по неделям</h1>
      <p>Выберите неделю на графике. Сводка и удержания обновятся на примере данных магазина.</p>
      <OverviewDemo />
    </Demo>
  );
}
