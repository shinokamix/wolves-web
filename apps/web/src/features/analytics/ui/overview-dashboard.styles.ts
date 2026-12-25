import styled from '@emotion/styled';
import { AnalyticsLayout } from './analytics-layout.styles';

export const Dashboard = styled(AnalyticsLayout)`
  h2,
  ol {
    margin: 0;
  }
  .section-head,
  li {
    display: flex;
    align-items: center;
  }
  h2 {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.025em;
  }
  .tiles,
  .breakdown {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .metric-skeleton {
    height: clamp(170px, 29cqw, 285px);
    border-radius: var(--radius-panel);
  }
  .tiles footer b {
    white-space: nowrap;
  }
  @container (max-width:320px) {
    .tiles footer:has(b) span {
      display: none;
    }
    .tiles footer b {
      margin-inline: auto;
    }
  }
  .profit-prompt {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: clamp(14px, 2.4cqw, 24px);
    box-shadow: none;
    color: var(--muted);
    font-size: 13px;
  }
  .profit-prompt h2 {
    font-size: 13px;
    font-weight: 400;
  }
  .profit-prompt p {
    margin-block: auto;
  }
  .profit-prompt strong {
    display: block;
    color: var(--text);
    font-size: clamp(18px, 4cqw, 28px);
    font-weight: 500;
    letter-spacing: -0.04em;
  }
  .profit-prompt a {
    color: var(--text);
    text-underline-offset: 3px;
    text-decoration-color: var(--ring);
  }
  .profit-prompt a:hover {
    text-decoration-color: currentColor;
  }
  .profit-note {
    margin-top: 12px;
  }
  @container analytics (max-width:510px) {
    .profit-prompt {
      padding: 10px;
      font-size: 12px;
      gap: 6px;
    }
    .profit-prompt h2 {
      font-size: 12px;
    }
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
  @container analytics (max-width:680px) {
    .breakdown {
      grid-template-columns: 1fr;
    }
    .tiles {
      gap: 10px;
    }
  }
  @container analytics (max-width:285px) {
    .tiles {
      grid-template-columns: 1fr;
    }
  }
`;
