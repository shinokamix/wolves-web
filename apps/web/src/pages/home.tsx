import React, { useState } from 'react';
import styled from '@emotion/styled';
import { ShieldCheck, SignOut } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';
import { authClient } from '@/shared/api/auth-client';
import { Button } from '@/shared/ui';

const Page = styled.div`
  min-height: 100vh;

  header {
    background: var(--surface);
    border-bottom: 1px solid var(--border);
  }

  .bar {
    max-width: 960px;
    margin: 0 auto;
    padding: 0 24px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .brand {
    font-size: 15px;
    font-weight: 600;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .email {
    font-size: 13px;
    color: var(--muted);
    font-family: var(--font-mono);
  }

  main {
    max-width: 960px;
    margin: 0 auto;
    padding: 48px 24px;
  }

  section {
    max-width: 560px;
    min-height: 180px;
    padding: 24px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }

  h1 {
    margin: 0 0 8px;
    font-size: 22px;
  }

  p {
    margin: 0 0 20px;
    color: var(--muted);
  }

  .row {
    display: flex;
    gap: 10px;
  }

  .trust {
    margin-top: 16px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--muted);
  }
`;

export default function HomePage() {
  const { data: session, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Page>
      <header>
        <div className="bar">
          <span className="brand">wolves-web</span>
          <div className="actions">
            {isPending ? null : session?.user ? (
              <>
                <span className="email">{session.user.email}</span>
                <Button
                  variant="secondary"
                  disabled={signingOut}
                  onClick={() => {
                    void handleSignOut();
                  }}
                >
                  <SignOut size={16} />
                  {signingOut ? 'Выходим…' : 'Выйти'}
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" render={<Link to="/login" />} nativeButton={false}>
                  Войти
                </Button>
                <Button render={<Link to="/register" />} nativeButton={false}>
                  Создать аккаунт
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section aria-busy={isPending || undefined}>
          {isPending ? null : session?.user ? (
            <>
              <h1>Вы вошли в аккаунт</h1>
              <p>
                Активная сессия для <strong>{session.user.email}</strong>. Следующий шаг — загрузка
                отчёта реализации Wildberries и «Мост денег».
              </p>
            </>
          ) : (
            <>
              <h1>Реальная прибыль и проверка удержаний WB и Ozon</h1>
              <p>
                Считаем прибыль по отчётам реализации, объясняем каждую цифру до строки и находим,
                где маркетплейс недоплатил.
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
            </>
          )}
        </section>
      </main>
    </Page>
  );
}
