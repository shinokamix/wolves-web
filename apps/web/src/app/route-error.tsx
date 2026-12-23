import React from 'react';
import styled from '@emotion/styled';
import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { Button, Card } from '@/shared/ui';

const ErrorScreen = styled.main`
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;

  section {
    width: 100%;
    max-width: 440px;
    padding: 24px;
  }

  h1 {
    margin: 0 0 12px;
    font-size: 20px;
  }

  p {
    margin: 0 0 20px;
    color: var(--muted);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
`;

export function RouteError() {
  const router = useRouter();
  const retrying = useRouterState({ select: (state) => state.isLoading });

  return (
    <ErrorScreen>
      <Card>
        <div role="alert">
          <h1>Не удалось открыть страницу</h1>
          <p>Попробуйте ещё раз или вернитесь на главную.</p>
        </div>
        <div className="actions">
          <Button disabled={retrying} aria-busy={retrying} onClick={() => void router.invalidate()}>
            Повторить
          </Button>
          <Button variant="secondary" nativeButton={false} render={<Link to="/" />}>
            На главную
          </Button>
        </div>
      </Card>
    </ErrorScreen>
  );
}
