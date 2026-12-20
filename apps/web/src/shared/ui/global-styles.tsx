import React from 'react';
import { Global, css } from '@emotion/react';

const globalStyles = css`
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap');

  :root {
    --bg: #fafafa;
    --surface: #ffffff;
    --subtle: rgb(0 0 0 / 4%);
    --border: rgb(0 0 0 / 8%);
    --input: rgb(0 0 0 / 10%);
    --text: #262626;
    --muted: #666666;
    --positive: #047857;
    --danger: #b91c1c;
    --danger-bg: #fef2f2;
    --font-sans: 'Onest', system-ui, -apple-system, sans-serif;
    --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
    --radius: 10px;
    --radius-sm: 6px;
    --radius-panel: 16px;
    --ring: #a3a3a3;
    --shadow-focus: 0 0 0 3px color-mix(in srgb, var(--ring) 24%, transparent);
    --shadow-control: 0 1px 2px rgb(0 0 0 / 5%), inset 0 -1px rgb(0 0 0 / 4%);
    --shadow-popup: 0 4px 6px -1px rgb(0 0 0 / 5%), 0 2px 4px -2px rgb(0 0 0 / 5%);
    --control-height: 32px;
    --control-font: 14px;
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
