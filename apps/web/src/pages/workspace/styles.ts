import { css } from '@emotion/react';

import { popupMotion } from '@/shared/ui';

export const workspaceStyles = css`
  [data-slot='sidebar-inset'] > header {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
    height: 56px;
    padding: 0 24px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    font-weight: 500;
  }
  [data-slot='sidebar-inner'] .wordmark {
    display: grid;
    gap: 3px;
    padding: 6px 8px;
    font-size: 20px;
    text-decoration: none;
    color: var(--text);
    border-radius: var(--radius);
  }
  [data-slot='sidebar-inner'] .brand-sub {
    color: var(--muted);
    font-size: 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  [data-slot='sidebar-page'] {
    display: flex;
    flex-direction: column;
    flex: 1;
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    padding: 32px clamp(24px, 4vw, 64px) 72px;
  }

  [data-slot='sidebar-page']:has(> [data-slot='agent-chat']) {
    min-height: 0;
    max-width: none;
    padding: 0;
  }

  @media (max-width: 767px) {
    [data-slot='sidebar-page'] {
      padding: 20px 16px 40px;
    }
    [data-slot='sidebar-inset'] > header {
      height: 54px;
      padding: 0 12px;
      gap: 6px;
    }
  }

  [data-slot='sidebar-inner'] .user-mark,
  [data-slot='user-menu'] .user-mark {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: var(--radius);
    background: var(--input);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
  }

  [data-slot='sidebar-inner'] .user-copy,
  [data-slot='user-menu'] .user-copy {
    display: grid;
    flex: 1;
    min-width: 0;
    line-height: 1.25;
    text-align: left;
  }

  [data-slot='sidebar-inner'] .user-email,
  [data-slot='user-menu'] .user-email {
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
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
    ${popupMotion}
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

  [data-slot='user-menu-item'][data-highlighted] {
    background: var(--subtle);
  }

  [data-slot='user-menu-item'][data-disabled] {
    opacity: 0.45;
    cursor: not-allowed;
  }

  [data-slot='sidebar-inner'] .wordmark:focus-visible,
  [data-slot='user-menu-item']:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
`;
