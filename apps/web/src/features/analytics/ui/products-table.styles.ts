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
  .skeleton span {
    display: block;
    width: 70%;
    height: 12px;
    background: var(--surface);
    border-radius: var(--radius-sm);
  }
  .skeleton td span {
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
`;
