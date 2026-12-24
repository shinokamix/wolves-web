import styled from '@emotion/styled';

export const Dashboard = styled.div`
  container: overview / inline-size;
  font-variant-numeric: tabular-nums;
  min-width: 0;
  h1,
  h2,
  p,
  ol {
    margin: 0;
  }
  h1 {
    font-size: clamp(24px, 5cqw, 32px);
    font-weight: 500;
    letter-spacing: -0.045em;
  }
  h2 {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.025em;
  }
  .caption,
  footer,
  .label {
    font-size: 13px;
    color: var(--muted);
    font-weight: 400;
  }
  .toolbar,
  .title,
  .periods,
  .section-head,
  footer,
  .readout,
  li {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .toolbar,
  footer {
    justify-content: space-between;
  }
  .toolbar {
    flex-wrap: wrap;
    margin-bottom: 22px;
    gap: 14px;
  }
  .title {
    align-items: baseline;
    gap: 14px;
  }
  .periods {
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
  .periods button {
    height: 30px;
    padding: 0 10px;
    font-size: 12px;
    border-radius: var(--radius-sm);
  }
  .periods [aria-pressed='true'] {
    background: var(--surface);
    color: var(--text);
  }
  .tiles,
  .breakdown {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .tile {
    container-type: inline-size;
    padding: clamp(14px, 2.4cqw, 24px);
    box-shadow: none;
  }
  .metrics strong {
    display: block;
    font-size: clamp(15px, 10.4cqw, 32px);
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.045em;
    margin-top: 5px;
  }
  .plot {
    position: relative;
    height: clamp(86px, 29cqw, 145px);
    margin: 14px -5px 6px;
  }
  canvas {
    touch-action: pan-y;
    cursor: crosshair;
  }
  canvas:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
  footer {
    font-size: 11px;
  }
  footer b {
    color: var(--text);
    font-weight: 500;
  }
  .readout {
    justify-content: center;
    font-size: 12px;
    min-height: 28px;
    margin-top: 8px;
  }
  .readout button {
    width: 26px;
    height: 26px;
    padding: 0;
  }
  .breakdown {
    margin-top: 16px;
    border-top: 1px solid var(--border);
    padding-top: 22px;
    gap: clamp(24px, 5cqw, 56px);
  }
  .section-head {
    min-height: 24px;
    gap: 5px;
  }
  .section-head .caption {
    margin-left: auto;
    font-size: 12px;
  }
  ol {
    padding: 0;
    margin-top: 8px;
  }
  li {
    padding: 9px 0;
    font-size: 13px;
    gap: 10px;
  }
  li + li {
    border-top: 1px solid var(--border);
  }
  li svg {
    flex: none;
    padding: 5px;
    border-radius: var(--radius-sm);
    color: var(--muted);
    background: var(--surface);
  }
  li span:first-of-type {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li span:last-child {
    margin-left: auto;
    white-space: nowrap;
  }
  .error-box {
    display: flex;
    gap: 12px;
    align-items: center;
    flex-wrap: wrap;
    color: var(--danger);
  }
  @container overview (max-width:680px) {
    .title {
      flex-direction: column;
      gap: 2px;
    }
    .title .caption {
      font-size: 12px;
    }
    .breakdown {
      grid-template-columns: 1fr;
    }
    .tiles {
      gap: 10px;
    }
    .tile {
      padding: 12px;
    }
    .label {
      font-size: 12px;
    }
    .plot {
      height: 78px;
      margin-top: 9px;
    }
    footer {
      font-size: 10px;
      gap: 2px;
    }
    footer:has(b) span {
      visibility: hidden;
    }
  }
  @container overview (max-width:510px) {
    .title,
    .periods {
      width: 100%;
    }
    .title {
      flex-direction: row;
      justify-content: space-between;
    }
    .periods button {
      flex: 1;
      padding: 0 3px;
    }
    .tile {
      padding: 10px;
    }
    .tile strong {
      font-size: clamp(13px, 11.5cqw, 22px);
    }
  }
  @container overview (max-width:285px) {
    .tiles {
      grid-template-columns: 1fr;
    }
    .periods {
      flex-wrap: wrap;
    }
  }
`;
