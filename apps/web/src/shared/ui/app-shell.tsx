import React from 'react';
import styled from '@emotion/styled';
import { ChartBar, GearSix, SignOut } from '@phosphor-icons/react';
import { Link } from '@tanstack/react-router';

export type NavSection = 'overview' | 'settings';

export interface AppShellProps {
  activeSection: NavSection;
  userEmail: string;
  shopName?: string | null;
  signingOut: boolean;
  onSignOut: () => void;
  children: React.ReactNode;
}

const Shell = styled.div`
  min-height: 100vh;
  display: flex;
  background: var(--bg);

  aside {
    width: 220px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 16px 12px;
    border-right: 1px solid var(--border);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 8px;
    text-decoration: none;
    color: var(--text);
  }

  .brand:focus-visible,
  nav a:focus-visible,
  .signout:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }

  .brand-mark {
    width: 26px;
    height: 26px;
    border-radius: var(--radius);
    background: var(--text);
    color: var(--surface);
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 600;
    flex-shrink: 0;
  }

  .brand-meta {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .brand-name {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .brand-sub {
    font-size: 12px;
    color: var(--muted);
  }

  nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  nav a {
    display: flex;
    align-items: center;
    gap: 9px;
    height: 34px;
    padding: 0 10px;
    border: 1px solid transparent;
    border-radius: var(--radius);
    font-size: 13px;
    font-weight: 500;
    color: var(--muted);
    text-decoration: none;
  }

  nav a:hover {
    background: var(--subtle);
    color: var(--text);
  }

  nav a[data-active='true'] {
    background: var(--surface);
    border-color: var(--border);
    color: var(--text);
  }

  .account {
    margin-top: auto;
    padding-top: 12px;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .user-email {
    padding: 0 8px;
    font-size: 12px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .signout {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 32px;
    padding: 0 8px;
    border: none;
    border-radius: var(--radius);
    background: transparent;
    color: var(--muted);
    font-size: 13px;
    cursor: pointer;
    text-align: left;
  }

  .signout:hover:not(:disabled) {
    background: var(--subtle);
    color: var(--text);
  }

  .signout:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  main {
    flex: 1;
    min-width: 0;
    width: 100%;
    max-width: 880px;
    margin: 0 auto;
    padding: 28px 28px 64px;
  }

  @media (max-width: 768px) {
    flex-direction: column;

    aside {
      width: 100%;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        'brand signout'
        'nav nav';
      gap: 4px 12px;
      padding: 12px;
      border-right: none;
      border-bottom: 1px solid var(--border);
    }

    .brand {
      grid-area: brand;
    }

    nav {
      grid-area: nav;
      flex-direction: row;
    }

    .account {
      grid-area: signout;
      margin-top: 0;
      padding-top: 0;
      border-top: none;
      align-items: flex-end;
    }

    .user-email {
      display: none;
    }

    .signout {
      width: auto;
    }

    main {
      padding: 20px 16px 48px;
    }
  }
`;

export function AppShell({
  activeSection,
  userEmail,
  shopName,
  signingOut,
  onSignOut,
  children,
}: AppShellProps) {
  return (
    <Shell>
      <aside aria-label="Навигация">
        <Link to="/" className="brand">
          <span className="brand-mark">W</span>
          <span className="brand-meta">
            <span className="brand-name">{shopName ?? 'wolves-web'}</span>
            <span className="brand-sub">{shopName ? 'Wildberries' : 'Финансы WB'}</span>
          </span>
        </Link>

        <nav aria-label="Разделы">
          <Link to="/" data-active={activeSection === 'overview'}>
            <ChartBar size={16} />
            Обзор
          </Link>
          <Link to="/settings" data-active={activeSection === 'settings'}>
            <GearSix size={16} />
            Настройки
          </Link>
        </nav>

        <div className="account">
          <span className="user-email" title={userEmail}>
            {userEmail}
          </span>
          <button type="button" className="signout" disabled={signingOut} onClick={onSignOut}>
            <SignOut size={15} />
            {signingOut ? 'Выходим…' : 'Выйти'}
          </button>
        </div>
      </aside>

      <main>{children}</main>
    </Shell>
  );
}
