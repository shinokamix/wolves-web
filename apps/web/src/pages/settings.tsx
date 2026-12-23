import React from 'react';
import styled from '@emotion/styled';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouteContext } from '@tanstack/react-router';
import { SignOut } from '@phosphor-icons/react';
import { MarketplaceSettings } from '@/features/reports';
import { useShopQuery, WbConnection } from '@/features/shop';
import { Button } from '@/shared/ui';
import { authClient } from '@/shared/api/auth-client';

const Layout = styled.div`
  width: min(100%, 680px);
  margin-inline: auto;
  h1 {
    font-size: clamp(26px, 4vw, 32px);
    font-weight: 500;
    letter-spacing: -0.045em;
    margin: 0 0 28px;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.025em;
  }
  > section {
    border-top: 1px solid var(--border);
    padding: 28px 0;
  }
  > section form {
    max-width: 460px;
  }
  .account {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    overflow-wrap: anywhere;
  }
  .account [role='alert'] {
    width: 100%;
    color: var(--danger);
  }
  .sub {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }

  .error-box {
    max-width: 520px;
    padding: 14px 16px;
    background: var(--danger-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--danger);
    font-size: 13px;
  }
`;

export default function SettingsPage() {
  const shopQuery = useShopQuery();
  const { user } = useRouteContext({ from: '/_workspace' });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = React.useState(false);
  const [signOutFailed, setSignOutFailed] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (error) {
        setSignOutFailed(true);
        return;
      }
      queryClient.clear();
      await navigate({ to: '/', replace: true });
    } catch {
      setSignOutFailed(true);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Layout>
      <h1>Настройки</h1>
      <section className="account">
        <div>
          <h2>Аккаунт</h2>
          <p className="sub">{user.email}</p>
        </div>
        <Button
          variant="secondary"
          disabled={signingOut}
          aria-busy={signingOut}
          onClick={() => void handleSignOut()}
        >
          <SignOut size={16} />
          Выйти
        </Button>
        {signOutFailed && (
          <p className="sub" role="alert">
            Не удалось выйти. Попробуйте ещё раз.
          </p>
        )}
      </section>
      {shopQuery.isPending ? (
        <p className="sub">Загружаем настройки…</p>
      ) : shopQuery.isError ? (
        <div className="error-box" role="alert">
          <span>{shopQuery.error.message}</span>
          <Button
            variant="secondary"
            onClick={() => {
              void shopQuery.refetch();
            }}
          >
            Повторить
          </Button>
        </div>
      ) : (
        <>
          <WbConnection shop={shopQuery.data} />
          <MarketplaceSettings />
        </>
      )}
    </Layout>
  );
}
