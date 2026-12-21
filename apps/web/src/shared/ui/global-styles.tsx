import React from 'react';
import { Global, css } from '@emotion/react';

const globalStyles = css`
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap');

  :root {
    color-scheme: dark;
    --bg: #0a0a0a;
    --surface: #141414;
    --subtle: rgb(255 255 255 / 4%);
    --border: rgb(255 255 255 / 6%);
    --input: rgb(255 255 255 / 8%);
    --text: #f5f5f5;
    --muted: #a3a3a3;
    --positive: #34d399;
    --warning: #fbbf24;
    --danger: #f87171;
    --danger-bg: rgb(248 113 113 / 10%);
    --font-sans: 'Onest', system-ui, -apple-system, sans-serif;
    --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
    --radius: 10px;
    --radius-sm: 6px;
    --radius-panel: 16px;
    --ring: #737373;
    --shadow-focus: 0 0 0 3px color-mix(in srgb, var(--ring) 24%, transparent);
    --shadow-control: 0 -1px rgb(255 255 255 / 6%), 0 1px 2px rgb(0 0 0 / 5%);
    --shadow-popup: 0 4px 12px rgb(0 0 0 / 32%);
    --control-height: 32px;
    --control-font: 14px;
    --motion-quick: 120ms ease-out;
    --motion-enter: 180ms cubic-bezier(0.2, 0, 0, 1);
  }

  @media (max-width: 639px) {
    :root {
      --control-height: 36px;
      --control-font: 16px;
    }
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-sans);
    font-size: 14px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }

  button,
  input,
  textarea,
  select {
    font: inherit;
  }
`;

export function GlobalStyles() {
  return <Global styles={globalStyles} />;
}
