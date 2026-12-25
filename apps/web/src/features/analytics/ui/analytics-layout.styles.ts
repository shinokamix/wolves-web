import styled from '@emotion/styled';

export const AnalyticsLayout = styled.div`
  container: analytics / inline-size;
  font-variant-numeric: tabular-nums;
  min-width: 0;
  h1,
  p {
    margin: 0;
  }
  h1 {
    font-size: clamp(24px, 5cqw, 32px);
    font-weight: 500;
    letter-spacing: -0.045em;
  }
  .caption {
    font-size: 13px;
    color: var(--muted);
    font-weight: 400;
  }
  .toolbar,
  .title,
  .periods {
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
  .error-box {
    display: flex;
    gap: 12px;
    align-items: center;
    flex-wrap: wrap;
    color: var(--danger);
  }
  @container analytics (max-width:680px) {
    .title {
      flex-direction: column;
      gap: 2px;
    }
    .title .caption {
      min-height: 1.5em;
      font-size: 12px;
    }
  }
  @container analytics (max-width:510px) {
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
  @container analytics (max-width:285px) {
    .periods {
      flex-wrap: wrap;
    }
  }
`;
