import styled from '@emotion/styled';
export const Page = styled.main`
  width: min(880px, calc(100% - 36px));
  margin: auto;
  padding: 32px 0 96px;
  header,
  .title,
  .brand,
  .heading,
  .line,
  [role='tablist'] {
    display: flex;
    align-items: center;
  }
  header,
  .heading {
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
  }
  header {
    padding-bottom: 24px;
    border-bottom: 1px solid var(--border);
  }
  .brand {
    color: inherit;
    text-decoration: none;
    font-size: 26px;
  }
  h1,
  h2,
  p {
    margin: 0;
  }
  h1 {
    margin-left: 14px;
    padding-left: 14px;
    border-left: 1px solid var(--input);
    color: var(--muted);
    font-size: 14px;
    font-weight: 400;
  }
  h2 {
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.025em;
  }
  small,
  code {
    font-size: 12px;
    line-height: 18px;
    color: var(--muted);
  }
  code {
    font-family: var(--font-mono);
  }
  .display {
    font-size: 32px;
    line-height: 40px;
    font-weight: 500;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
  }
  [role='tablist'] {
    position: relative;
    padding: 2px;
    border-radius: var(--radius);
    background: var(--subtle);
  }
  [role='tab'],
  .swatches button {
    background: transparent;
    border: 0;
    color: inherit;
    cursor: pointer;
    padding: 0;
  }
  [role='tab'] {
    padding: 0 12px;
    height: 30px;
    font-weight: 500;
    border-radius: 8px;
    color: var(--muted);
  }
  @media (hover: hover) {
    [role='tab']:hover {
      color: var(--text);
    }
  }
  [role='tab'][data-active] {
    color: var(--text);
  }
  .tab-indicator {
    position: absolute;
    pointer-events: none;
    left: 0;
    top: var(--active-tab-top);
    height: var(--active-tab-height);
    width: var(--active-tab-width);
    transform: translateX(var(--active-tab-left));
    border-radius: 8px;
    @media (prefers-reduced-motion: no-preference) {
      transition:
        transform var(--motion-enter),
        width var(--motion-enter);
    }
    background: var(--input);
    box-shadow: var(--shadow-control);
  }
  button:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
  }
  [role='tablist']:has(:focus-visible) .tab-indicator {
    transition: none;
  }
  .catalog section {
    display: grid;
    grid-template-columns: 31% minmax(0, 1fr);
    align-items: center;
    gap: 6%;
    padding: 30px 0;
    border-bottom: 1px solid var(--border);
  }
  .catalog p,
  .period {
    color: var(--muted);
    font-size: 13px;
  }
  .catalog p {
    margin-top: 5px;
    text-wrap: pretty;
  }
  .catalog .line {
    gap: 10px;
  }
  .catalog output {
    min-width: 3ch;
    text-align: center;
    color: var(--muted);
    font-family: var(--font-mono);
  }
  .catalog .definitions {
    gap: 24px;
  }
  .definitions > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .warning {
    color: var(--warning);
  }
  .heading {
    margin: 36px 0 16px;
    gap: 12px;
  }
  .heading small {
    text-align: right;
  }
  .swatches {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 12px;
  }
  .swatches button {
    text-align: left;
    font-weight: 500;
    letter-spacing: -0.02em;
  }
  .swatches code {
    display: block;
    margin-top: 2px;
    font-weight: 400;
    letter-spacing: 0;
  }
  .sample {
    aspect-ratio: 1.26;
    display: grid;
    place-items: center;
    border-radius: var(--radius);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
    margin-bottom: 12px;
  }
  .sample svg {
    opacity: 0;
    background: var(--bg);
    border-radius: 50%;
    padding: 7px;
    width: 32px;
    height: 32px;
  }
  @media (hover: hover) {
    .swatches button:hover svg {
      opacity: 1;
    }
  }
  .swatches button:is([data-copied], :focus-visible) svg {
    opacity: 1;
  }
  .type > div {
    display: grid;
    grid-template-columns: 20% 1fr auto;
    align-items: center;
    gap: 12px;
    padding: 20px 0;
    border-top: 1px solid var(--border);
  }
  .type code:first-of-type:not(:last-child) {
    color: var(--text);
  }
  .line {
    gap: 12px;
    flex-wrap: wrap;
  }
  .radii code {
    padding: 24px;
    background: var(--surface);
    border: 1px solid var(--border);
  }
  .fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 128px;
    gap: 12px;
    align-items: start;
  }
  .fields > button {
    margin-top: 26px;
  }
  .positive {
    color: var(--positive);
  }
  .danger {
    background: var(--danger-bg);
    color: var(--danger);
  }
  .report {
    padding: 24px;
  }
  .report .display {
    margin: 24px 0;
  }
  .bars {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 3%;
    font-variant-numeric: tabular-nums;
  }
  .bars div {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
  }
  .bars span {
    background: var(--text);
    opacity: 0.8;
    width: 100%;
    border-radius: 6px 6px 0 0;
  }
  .chat {
    max-width: 680px;
    margin: auto;
  }
  .chat div {
    width: fit-content;
    margin-left: auto;
    padding: 10px 16px;
    background: var(--subtle);
    border-radius: var(--radius-panel);
  }
  .chat p > span {
    line-height: inherit;
  }
  .chat p {
    display: flex;
    gap: 12px;
    margin: 24px 0;
    line-height: 1.7;
  }
  @media (max-width: 380px) {
    .remove-text {
      display: none;
    }
    .catalog [data-variant='secondary'] {
      width: 36px;
      padding: 0;
    }
  }
  @media (max-width: 500px) {
    .catalog .line {
      gap: 8px;
    }
    .reset-text {
      display: none;
    }
    .catalog [data-variant='ghost'] {
      width: 36px;
      padding: 0;
    }
    .catalog output {
      min-width: 2ch;
    }
  }
  @media (max-width: 760px) {
    .catalog section {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
      padding: 24px 0;
    }
    .catalog .definitions {
      gap: 18px;
    }
  }
  @media (max-width: 680px) {
    padding-top: 20px;
    header {
      gap: 20px;
    }
    [role='tablist'] {
      width: 100%;
    }
    [role='tab'] {
      flex: 1;
      font-size: 13px;
      padding: 0 4px;
    }
    .swatches {
      grid-template-columns: repeat(4, 1fr);
    }
    .heading {
      margin: 34px 0 16px;
      flex-wrap: wrap;
    }
    .heading small {
      text-align: left;
    }
    .swatches {
      gap: 16px 8px;
    }
    .swatches button {
      font-size: 12px;
    }
    .swatches code {
      font-size: 11px;
    }
    .sample {
      aspect-ratio: 1;
      margin-bottom: 8px;
    }
    .type > div {
      grid-template-columns: 1fr auto;
      gap: 8px;
    }
    .type [data-sample] {
      grid-area: 2/1/3/3;
    }

    .fields {
      grid-template-columns: minmax(0, 1fr);
      gap: 6px;
    }
    .fields > button {
      margin-top: 0;
    }
    .report {
      padding: 14px;
    }
    .report .line {
      gap: 4px;
    }
    .report button {
      font-size: 13px;
      padding: 0 6px;
    }
  }
`;
