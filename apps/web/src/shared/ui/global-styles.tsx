import React from 'react';
import { Global, css } from '@emotion/react';

const globalStyles = css`
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap');

  :root {
    --bg: #fafafa;
    --surface: #ffffff;
    --subtle: #f3f3f2;
    --border: #e5e5e5;
    --text: #111111;
    --muted: #666666;
    --positive: #0e7c4b;
    --danger: #c62828;
    --danger-bg: #fef2f2;
    --font-sans: 'Onest', system-ui, -apple-system, sans-serif;
    --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
    --radius: 6px;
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
