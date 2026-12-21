import { Dialog } from '@base-ui/react/dialog';
import styled from '@emotion/styled';
import { Card } from '@/shared/ui';

export const ExpensePanel = styled(Card)`
  .expenses {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-top: 20px;
  }
  .expense {
    display: block;
    width: calc(100% + 16px);
    margin-left: -8px;
    padding: 8px;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    text-align: left;
    color: var(--text);
  }
  button.expense {
    cursor: pointer;
  }
  @media (hover: hover) {
    button.expense:hover {
      background: var(--subtle);
    }
  }
  .expense[aria-expanded='true'] {
    background: var(--subtle);
  }
  .expense-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 7px;
    font-size: 13px;
  }
  .expense-value {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .expense-value svg {
    color: var(--muted);
  }
  .track {
    display: block;
    height: 4px;
    border-radius: 2px;
    background: var(--subtle);
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--muted);
  }
  .empty-expenses {
    display: flex;
    min-height: 310px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    color: var(--muted);
    font-size: 13px;
    text-align: center;
  }
  .excluded {
    border-top: 1px solid var(--border);
    margin-top: 6px;
    padding-top: 6px;
  }
  .excluded .expense-top {
    margin: 0;
    color: var(--muted);
  }
`;

export const Backdrop = styled(Dialog.Backdrop)`
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 28%);
  z-index: 60;
`;

export const Details = styled(Dialog.Popup)`
  position: fixed;
  z-index: 61;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  width: min(840px, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  overflow: auto;
  padding: clamp(16px, 3vw, 24px);
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-popup);
  .section-head,
  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .section-head {
    justify-content: space-between;
    margin-bottom: 12px;
  }
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }
  .close {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    flex-shrink: 0;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
  }
  @media (hover: hover) {
    .close:hover {
      background: var(--subtle);
      color: var(--text);
    }
  }
  .caption {
    margin: 8px 0 0;
    color: var(--muted);
    font-size: 13px;
  }
  .scroll {
    overflow: auto;
    max-height: 52dvh;
    margin-top: 16px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  th {
    position: sticky;
    top: 0;
    text-align: left;
    font-weight: 500;
    color: var(--muted);
    background: var(--bg);
    white-space: nowrap;
  }
  th,
  td {
    padding: 12px;
    border-bottom: 1px solid var(--border);
  }
  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .source {
    font-family: var(--font-mono);
    white-space: nowrap;
  }
  @media (max-width: 600px) {
    thead {
      position: absolute;
      clip-path: inset(50%);
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    tr {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 4px 8px;
      padding: 12px 0;
      border-top: 1px solid var(--border);
    }
    td {
      padding: 0;
      border: 0;
      overflow-wrap: anywhere;
      color: var(--muted);
      font-size: 12px;
    }
    .operation,
    .num {
      grid-row: 1;
      font-weight: 500;
      color: var(--text);
      font-size: 14px;
    }
    .num,
    .source {
      grid-column: 2;
      text-align: right;
    }
    .source {
      grid-row: 2;
    }
    .article {
      grid-column: 1;
      grid-row: 2;
    }
    .date {
      grid-column: 1 / -1;
    }
  }
  .pager {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
    font-size: 12px;
  }
  .notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px;
    font-size: 13px;
  }
  .error {
    color: var(--danger);
    background: var(--danger-bg);
  }
`;
