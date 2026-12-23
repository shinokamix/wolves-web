import { css } from '@emotion/react';

export const workspaceStyles = css`
  [data-slot='sidebar-inner'] .wordmark {
    display: inline-flex;
    padding: 6px;
    font-size: 18px;
    text-decoration: none;
    color: var(--text);
    border-radius: var(--radius);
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
  }

  [data-slot='sidebar-inner'] .wordmark:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
`;
