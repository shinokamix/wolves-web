import styled from '@emotion/styled';
import { Card } from '@/shared/ui';

export const TrendPanel = styled(Card)`
  display: flex;
  flex-direction: column;
  .chart-metrics {
    display: inline-flex;
    gap: 2px;
    padding: 3px;
    border-radius: var(--radius);
    background: var(--subtle);
  }
  .chart-metrics button {
    height: 34px;
    padding: 0 9px;
    font-size: 12px;
  }
  .chart-metrics button[aria-pressed='true'] {
    background: var(--surface);
    color: var(--text);
  }

  .chart-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    color: var(--muted);
    font-size: 12px;
    margin-top: 16px;
  }
  .chart-legend span {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }
  .chart-legend span::before {
    content: '';
    width: 18px;
    border-top: 2px solid var(--text);
  }
  .chart-legend span + span::before {
    border-top: 2px dashed var(--muted);
  }
  .chart-canvas,
  .chart-empty {
    flex: 1;
    min-height: 260px;
    height: 260px;
    margin-top: 24px;
  }
  .chart-canvas {
    position: relative;
    min-width: 0;
    canvas {
      max-width: 100%;
    }
  }
  @media (pointer: coarse) {
    .chart-metrics button {
      height: 40px;
    }
  }
  canvas[role='slider'] {
    cursor: default;
    touch-action: pan-y pinch-zoom;
  }
  canvas[role='slider']:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }
  .chart-data {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .chart-empty {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 10px;
    text-align: center;
    color: var(--muted);
    font-size: 13px;
  }
  .chart-empty span {
    font-size: 12px;
  }
  @container overview (max-width: 380px) {
    .chart-metrics {
      width: 100%;
    }
    .chart-metrics button {
      flex: 1;
      padding: 0 3px;
      font-size: 11px;
    }
  }
`;
