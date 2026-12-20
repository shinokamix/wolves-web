import styled from '@emotion/styled';
import { Dialog } from '@base-ui/react/dialog';
import { Menu } from '@base-ui/react/menu';
import { Card } from '@/shared/ui';

export const Panel = styled(Card)`
  max-width: 520px;
  margin-top: 16px;
  padding: clamp(16px, 3vw, 24px);
  display: grid;
  gap: 8px;
  font-size: 13px;
  header {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  h2 {
    margin: 0 auto 0 0;
    font-size: 17px;
    font-weight: 600;
  }
  p {
    margin: 0;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .more {
    display: grid;
    place-items: center;
    border: 0;
    background: transparent;
    border-radius: var(--radius);
    cursor: pointer;
    width: 36px;
    height: 36px;
    &:hover,
    &[data-popup-open] {
      background: var(--subtle);
    }
  }
  a {
    color: var(--text);
    text-underline-offset: 3px;
  }
  .ok {
    color: var(--positive);
  }
  .error,
  [role='alert'] {
    color: var(--danger);
  }
  .warning {
    color: #885500;
  }
  .renew {
    justify-self: start;
    margin-top: 4px;
  }
`;

export const Actions = styled(Menu.Popup)`
  padding: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 13px;
  outline: none;
  [role='menuitem'] {
    padding: 8px 12px;
    border-radius: var(--radius);
    cursor: pointer;
    outline: none;
  }
  [data-highlighted] {
    background: var(--subtle);
  }
  [role='menuitem']:last-child {
    color: var(--danger);
  }
`;

export const Backdrop = styled(Dialog.Backdrop)`
  position: fixed;
  inset: 0;
  background: rgb(0 0 0 / 32%);
  z-index: 100;
`;

export const Popup = styled(Dialog.Popup)`
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(440px, calc(100vw - 32px));
  height: fit-content;
  max-height: calc(100dvh - 32px);
  overflow: auto;
  background: var(--surface);
  color: var(--text);
  border-radius: var(--radius-panel);
  box-shadow: var(--shadow-popup);
  padding: 24px;
  z-index: 101;
  font-size: 13px;
  .close {
    float: right;
    border: 0;
    display: grid;
    place-items: center;
    background: transparent;
    width: 28px;
    height: 28px;
    border-radius: var(--radius);
    color: var(--muted);
    cursor: pointer;
    &:hover {
      background: var(--subtle);
    }
  }
  h2 {
    font-size: 18px;
    margin: 0;
    font-weight: 600;
  }
  p {
    color: var(--muted);
    margin: 10px 0 16px;
  }
  a {
    color: var(--text);
    text-underline-offset: 3px;
  }
  footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 16px;
  }
  [role='alert'] {
    color: var(--danger);
    margin: 0;
  }
  .remove {
    background: var(--danger);
    border-color: var(--danger);
  }
`;
