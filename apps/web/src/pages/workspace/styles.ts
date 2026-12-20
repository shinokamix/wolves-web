import { css } from '@emotion/react';

export const workspaceStyles = css`
  [data-slot='sidebar-inset'] > header {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    height: 56px;
    padding: 0 24px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
  }

  @media (min-width: 768px) {
    [data-slot='sidebar-inset'] > header {
      background: var(--surface);
    }
  }

  [data-slot='header-bar'] {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  [data-slot='header-sep'] {
    width: 1px;
    height: 16px;
    background: var(--border);
  }

  [data-slot='crumbs'] {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 14px;
  }

  [data-slot='crumb-parent'] {
    color: var(--muted);
    text-decoration: none;
    white-space: nowrap;
  }

  [data-slot='crumb-parent']:hover {
    color: var(--text);
  }

  [data-slot='crumb-sep'] {
    flex-shrink: 0;
    color: var(--muted);
  }

  [data-slot='crumb-current'] {
    overflow: hidden;
    color: var(--text);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (max-width: 767px) {
    [data-slot='crumb-parent'],
    [data-slot='crumb-sep'] {
      display: none;
    }
  }

  [data-slot='sidebar-page'] {
    width: 100%;
    max-width: 1440px;
    margin: 0 auto;
    padding: 28px 32px 64px;
  }

  [data-slot='sidebar-page']:has(> [data-slot='agent-chat']) {
    flex: 1;
    min-height: 0;
    max-width: none;
    padding: 0;
  }

  @media (max-width: 767px) {
    [data-slot='sidebar-page'] {
      padding: 20px 16px 40px;
    }
    [data-slot='sidebar-inset'] > header {
      padding: 0 16px;
    }
  }

  [data-slot='sidebar-inner'] .brand-mark,
  [data-slot='sidebar-inner'] .user-mark,
  [data-slot='user-menu'] .user-mark {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: var(--radius);
    background: var(--text);
    color: var(--surface);
    font-size: 13px;
    font-weight: 600;
  }

  [data-slot='sidebar-inner'] .brand-meta,
  [data-slot='sidebar-inner'] .user-copy,
  [data-slot='user-menu'] .user-copy {
    display: grid;
    flex: 1;
    min-width: 0;
    line-height: 1.25;
    text-align: left;
  }

  [data-slot='sidebar-inner'] .brand-name,
  [data-slot='sidebar-inner'] .user-email,
  [data-slot='user-menu'] .user-email {
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  [data-slot='sidebar-inner'] .brand-sub {
    overflow: hidden;
    color: var(--muted);
    font-size: 12px;
    font-weight: 400;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  [data-slot='sidebar-inner'] .user-caret {
    flex-shrink: 0;
    margin-left: auto;
    color: var(--muted);
  }

  [data-slot='user-menu-positioner'] {
    z-index: 60;
    outline: none;
  }

  [data-slot='user-menu'] {
    min-width: 224px;
    padding: 4px;
    outline: none;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-popup);
  }

  [data-slot='user-menu-card'] {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 8px;
  }

  [data-slot='user-menu-sep'] {
    height: 1px;
    margin: 4px;
    background: var(--border);
  }

  [data-slot='user-menu-item'] {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 32px;
    padding: 0 8px;
    border: none;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text);
    font-size: 13px;
    text-align: left;
    cursor: pointer;
  }

  [data-slot='user-menu-item']:hover,
  [data-slot='user-menu-item'][data-highlighted] {
    background: var(--subtle);
  }

  [data-slot='user-menu-item'][data-disabled] {
    opacity: 0.45;
    cursor: not-allowed;
  }

  [data-slot='crumb-parent']:focus-visible,
  [data-slot='user-menu-item']:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
`;
