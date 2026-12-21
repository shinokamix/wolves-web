import styled from '@emotion/styled';

export const Dashboard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
  container: overview / inline-size;

  &.demo {
    background: var(--subtle);
    border-radius: 22px;
    padding: clamp(14px, 2.2vw, 36px);
  }
  .demo-heading {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .demo-heading h2 {
    font-size: 24px;
    letter-spacing: -0.035em;
  }
  .demo-period {
    text-align: right;
  }
  @container overview (max-width: 480px) {
    &.demo .toolbar {
      grid-template-columns: 1fr;
      gap: 6px;
    }
    .demo-period {
      text-align: left;
    }
    &.demo .panel {
      padding: 14px;
    }
  }

  &[data-empty='true'] {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr));
  }

  h2,
  p {
    margin: 0;
  }

  h2 {
    font-size: 16px;
    line-height: 1.4;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .caption {
    color: var(--muted);
    font-size: 13px;
    margin-top: 6px;
  }
  .toolbar .caption > span + :not(p)::before {
    content: ' · ';
    color: var(--muted);
  }
  .toolbar .caption [role='alert'] {
    color: var(--danger);
  }
  .toolbar,
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
  }
  .actions,
  .report-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .toolbar .actions {
    flex-wrap: wrap;
    max-width: 100%;
  }
  .period-select {
    min-width: 196px;
  }
  button:focus-visible,
  summary:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }

  .metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
  }
  @container overview (min-width:601px) {
    .metrics {
      padding: 24px 0;
      border-block: 1px solid var(--border);
    }
    .metrics .metric-card {
      background: transparent;
      box-shadow: none;
      border: 0;
      border-radius: 0;
      padding: 0 clamp(12px, 2cqw, 28px);
    }
    .metrics .metric-card:first-of-type {
      padding-left: 0;
    }
    .metrics .metric-card:last-of-type {
      padding-right: 0;
    }
    .metrics .metric-card + .metric-card {
      border-left: 1px solid var(--border);
    }
  }
  .metric-card {
    display: flex;
    flex-direction: column;
    padding: 20px;
    container-type: inline-size;
  }
  .metric-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    min-height: 22px;
  }
  .metric-label {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--muted);
    font-size: 13px;
  }
  .metric-value {
    display: block;
    margin-top: 10px;
    font-size: clamp(17px, 10.5cqw, 36px);
    font-weight: 500;
    line-height: 1.2;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .metric-context {
    margin-top: 6px;
    color: var(--muted);
    font-size: 12px;
  }
  .positive {
    color: var(--positive);
  }
  .negative {
    color: var(--danger);
  }

  .charts {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(290px, 1fr);
    gap: 16px;
    align-items: stretch;
  }
  .panel {
    padding: 24px;
    box-shadow: none;
  }
  .section-head {
    min-height: 24px;
  }
  .report-archive {
    border: 1px solid var(--border);
    border-radius: var(--radius-panel);
    box-shadow: var(--shadow-control);
    background: var(--surface);
    overflow: hidden;
  }
  .report-archive > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 18px 24px;
    list-style: none;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
  }
  .report-archive > summary::-webkit-details-marker {
    display: none;
  }
  .archive-title {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }
  .archive-chevron {
    color: var(--muted);
  }
  .report-archive[open] .archive-chevron {
    rotate: 90deg;
  }
  .archive-statuses {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    color: var(--muted);
    font-size: 12px;
    font-weight: 400;
  }

  @container overview (max-width: 900px) {
    .charts {
      grid-template-columns: 1fr;
    }

    .metric-header {
      flex-wrap: wrap;
    }
  }
  @container overview (max-width: 600px) {
    .toolbar {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 6px 12px;
    }
    &:not(.demo) .toolbar {
      grid-template-columns: minmax(0, 1fr);
    }
    .toolbar .actions {
      display: contents;
    }

    .toolbar .caption {
      margin: 0;
      font-size: 12px;
    }
    .period-select {
      width: 100%;
      min-width: 0;
      font-size: 12px;
    }
    .report-actions {
      margin-top: 8px;
    }
    .report-actions > [data-variant='primary'] {
      flex: 1;
    }
    .report-actions > :is(button, a) {
      padding: 0 10px;
      font-size: 12px;
    }
    .metrics {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
      border: 1px solid var(--border);
      border-radius: var(--radius-panel);
      box-shadow: var(--shadow-control);
      background: var(--surface);
      padding: 0 16px;
    }
    .metric-card {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
      gap: 3px 8px;
      padding: 14px 0;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }
    .metric-card + .metric-card {
      border-top: 1px solid var(--border);
    }
    .metric-header {
      display: contents;
    }
    .metric-label {
      color: var(--text);
      font-weight: 500;
    }
    .metric-header > span {
      grid-column: 2;
      grid-row: 2;
      justify-self: end;
    }
    .metric-value {
      margin: 0;
      grid-column: 2;
      grid-row: 1;
      font-size: clamp(16px, 6cqw, 22px);
      text-align: right;
    }
    .metric-context {
      margin: 0;
      font-size: 11px;
    }

    .panel {
      padding: 20px;
    }
    .report-archive > summary {
      padding: 16px 20px;
      flex-wrap: wrap;
    }
  }
  @container overview (max-width: 345px) {
    .report-actions > :is(button, a) {
      gap: 5px;
      padding: 0 8px;
    }
    .report-actions > [data-variant='primary'] svg {
      display: none;
    }
  }
`;
