import React from 'react';
import styled from '@emotion/styled';
import { Link } from '@tanstack/react-router';
import { SessionExpired } from '../lib/request-error';
import { Button } from './button';

export const Skeleton = styled.div`
  min-height: 14px;
  border-radius: var(--radius);
  background: var(--input);
  @media (prefers-reduced-motion: no-preference) {
    animation: skeleton-pulse 1.4s ease-in-out infinite alternate;
  }
  @keyframes skeleton-pulse {
    to {
      opacity: 0.45;
    }
  }
`;

const Notice = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  color: var(--danger);
  font-size: 13px;
  overflow-wrap: anywhere;
  a {
    color: var(--text);
    text-underline-offset: 3px;
  }
`;

export function LoadError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <Notice role="alert">
      {error instanceof SyntaxError ? 'Сервер вернул некорректный ответ.' : error.message}
      {error instanceof SessionExpired ? (
        <Link to="/login">Войти</Link>
      ) : (
        <Button variant="secondary" onClick={retry}>
          Повторить
        </Button>
      )}
    </Notice>
  );
}
