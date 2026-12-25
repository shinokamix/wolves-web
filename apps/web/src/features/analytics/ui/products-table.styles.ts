import { Drawer } from '@base-ui/react/drawer';
import styled from '@emotion/styled';
import { fieldStyles } from '@/shared/ui/field-styles';
import { AnalyticsLayout } from './analytics-layout.styles';

export const Products = styled(AnalyticsLayout)`
  .controls,
  .filters {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
  }
  .controls {
    gap: 12px;
    justify-content: space-between;
    margin-bottom: 18px;
  }
  .search {
    position: relative;
    width: min(268px, 100%);
  }
  .search svg {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
  }
  input {
    ${fieldStyles}
  }
  .search input {
    width: 100%;
    padding-left: 34px;
  }
  .filters button,
  thead button {
    height: 30px;
    padding: 0 8px;
    font-size: 12px;
  }
  .filters [aria-pressed='true'] {
    background: var(--surface);
    color: var(--text);
  }
  .scroll {
    overflow-x: auto;
    scroll-padding-left: 130px;
  }
  table {
    width: 100%;
    border-spacing: 0;
    table-layout: fixed;
    min-width: 840px;
    font-size: 13px;
  }
  th,
  td {
    padding: 12px;
    text-align: right;
    white-space: nowrap;
    border-bottom: 1px solid var(--border);
  }
  th {
    font-weight: 500;
  }
  th:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    background: var(--bg);
    text-align: left;
    width: 16%;
    white-space: normal;
    overflow-wrap: anywhere;
    padding-left: 4px;
  }
  thead th:nth-child(5) {
    width: 188px;
  }
  thead th {
    font-size: 12px;
    color: var(--muted);
    padding-block: 6px;
  }
  thead button {
    margin-right: -8px;
    gap: 4px;
  }
  [aria-sort] button {
    color: var(--text);
  }
  thead th:not([aria-sort]) svg {
    opacity: 0;
  }
  thead th:not([aria-sort]) button:is(:hover, :focus-visible) svg {
    opacity: 0.55;
  }
  tbody td {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .skeleton {
    height: 66px;
  }
  .skeleton :is(td, th) > div {
    display: block;
    width: 70%;
    height: 12px;
    background: var(--surface);
    border-radius: var(--radius-sm);
  }
  .skeleton td > div {
    margin-left: auto;
  }
  .empty {
    height: 100px;
    text-align: left;
    color: var(--muted);
  }
  .empty span {
    position: sticky;
    left: 4px;
  }
  .error-box {
    margin-bottom: 12px;
    overflow-wrap: anywhere;
  }
  @media (hover: hover) {
    tbody tr:not(.skeleton):hover > :is(th, td:not(.empty)) {
      background: color-mix(in srgb, var(--text) 4%, var(--bg));
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .cost {
      transition:
        border-color var(--motion-quick),
        background-color var(--motion-quick);
    }
    thead svg {
      transition: opacity var(--motion-quick);
    }
  }
  small {
    display: block;
    margin-top: 3px;
    font-size: 12px;
    color: var(--muted);
  }
  td:has(.cost) {
    padding-block: 4px;
  }
  .cost-error {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    white-space: nowrap;
    font-size: 11px;
    color: var(--danger);
    gap: 2px;
    margin-right: -5px;
  }
  .cost-error button {
    padding: 0;
    height: 24px;
    width: 24px;
  }
  .cost-error a {
    color: inherit;
  }
  .cost {
    width: 128px;
    text-align: right;
    height: 32px;
    margin-right: -10px;
    padding: 0 9px;
  }
  .cost:not(:focus, :hover, [aria-invalid='true']) {
    border-color: transparent;
    background: transparent;
    box-shadow: none;
  }
  .cost:hover {
    border-color: var(--ring);
  }
  .cost::placeholder {
    color: var(--muted);
  }
  .cost[aria-busy='true'] {
    opacity: 0.55;
  }
  .loss,
  small[role='alert'] {
    color: var(--danger);
  }
  .gain {
    color: var(--positive);
  }
  .note {
    margin-top: 16px;
    line-height: 1.55;
  }
  @container analytics (max-width:640px) {
    .search {
      width: 100%;
    }
    .filters button {
      padding: 0 5px;
    }
    table {
      min-width: 720px;
    }
    th,
    td {
      padding-inline: 8px;
    }
    .scroll {
      scroll-padding-left: 98px;
    }
    th:first-child {
      width: 98px;
    }
    thead th:nth-child(5) {
      width: 144px;
    }
    thead th:last-child {
      width: 116px;
    }
    thead button {
      white-space: normal;
      text-align: right;
      line-height: 1.2;
    }
    .cost {
      width: 120px;
      margin-right: -7px;
      padding-inline: 6px;
    }
    small[role='alert'] {
      white-space: normal;
    }
  }

  @media (max-width: 767px) {
    table {
      min-width: 0;
    }
    th,
    td {
      padding-inline: 4px;
    }
    th:first-child {
      position: static;
      width: 34%;
    }
    thead th:last-child {
      width: 33%;
    }
    thead button {
      white-space: nowrap;
      gap: 3px;
      margin-right: -4px;
    }
    tbody tr {
      position: relative;
    }
    .product-trigger {
      background: none;
      border: 0;
      padding: 0;
      color: inherit;
      text-align: left;
      cursor: pointer;
      overflow-wrap: anywhere;
    }
    .product-trigger::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .product-trigger:focus-visible {
      outline: none;
    }
    .product-trigger:focus-visible::after {
      outline: 2px solid var(--ring);
      outline-offset: -2px;
    }
    tbody tr:has(.product-trigger:active) {
      background: var(--subtle);
    }
    @media (max-width: 374px) {
      table {
        font-size: 12px;
      }
      thead button {
        font-size: 11px;
      }
    }
  }
`;

export const SheetBackdrop = styled(Drawer.Backdrop)`
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgb(0 0 0 / 60%);
  opacity: calc(1 - var(--drawer-swipe-progress, 0));
  &[data-starting-style],
  &[data-ending-style] {
    opacity: 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    &:not([data-swiping]) {
      transition: opacity var(--motion-enter);
    }
  }
`;

export const SheetViewport = styled(Drawer.Viewport)`
  position: fixed;
  inset: 0;
  z-index: 61;
  display: flex;
  align-items: flex-end;
  padding-top: max(12px, env(safe-area-inset-top));
  padding-bottom: var(--drawer-keyboard-inset, 0px);
`;

export const Sheet = styled(Drawer.Popup)`
  width: 100%;
  max-height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: 20px 20px 0 0;
  background: var(--surface);
  color: var(--text);
  padding: 0 20px max(22px, env(safe-area-inset-bottom));
  font-variant-numeric: tabular-nums;
  outline: none;
  transform: translateY(var(--drawer-swipe-movement-y, 0px));
  &[data-starting-style],
  &[data-ending-style] {
    transform: translateY(100%);
  }
  @media (prefers-reduced-motion: no-preference) {
    &:not([data-swiping]) {
      transition: transform var(--motion-enter);
    }
  }
  header {
    position: relative;
    padding: 32px 42px 18px 0;
    touch-action: none;
    user-select: none;
    overflow-wrap: anywhere;
  }
  header::before {
    content: '';
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    width: 36px;
    height: 4px;
    border-radius: 4px;
    background: var(--ring);
  }
  h2 {
    margin: 0;
    font-size: 21px;
    font-weight: 500;
    letter-spacing: -0.03em;
  }
  p {
    margin: 2px 0 0;
    color: var(--muted);
    font-size: 13px;
  }
  header button {
    position: absolute;
    right: -10px;
    top: 24px;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: 0;
    background: transparent;
    color: var(--muted);
  }
  dl {
    margin: 0;
    display: grid;
    gap: 12px;
  }
  dl > div,
  .total {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  dt,
  .price {
    color: var(--muted);
  }
  dd {
    margin: 0;
    text-align: right;
  }
  .price {
    display: grid;
    gap: 8px;
    margin-block: 18px;
    padding-block: 16px;
    border-block: 1px solid var(--border);
  }
  input {
    ${fieldStyles} width: 100%;
    height: 44px;
    font-size: 16px;
  }
  .cost-error {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .cost-error a {
    color: inherit;
  }
  .total {
    font-size: 16px;
    font-weight: 500;
  }
  strong {
    font-weight: 500;
  }
  .gain {
    color: var(--positive);
  }
  .loss,
  [role='alert'] {
    color: var(--danger);
  }
`;
