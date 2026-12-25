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
  .caption {
    font-size: 13px;
    color: var(--muted);
    font-weight: 400;
  }
  .toolbar,
  .title,
  .periods,
  .section-head,
  li {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .toolbar {
    justify-content: space-between;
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
