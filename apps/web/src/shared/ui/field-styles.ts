import { css } from '@emotion/react';

export const fieldStyles = css`
  min-width: 0;
  height: var(--control-height);
  padding: 0 11px;
  border: 1px solid var(--input);
  border-radius: var(--radius);
  background: color-mix(in srgb, var(--input) 32%, transparent);
  color: var(--text);
  font-size: var(--control-font);
  box-shadow: var(--shadow-control);

  &:is([data-invalid], [aria-invalid='true']) {
    --ring: var(--danger);
    --shadow-focus: 0 0 0 3px color-mix(in srgb, var(--danger) 16%, transparent);
    border-color: color-mix(in srgb, var(--danger) 36%, transparent);
    box-shadow: none;
  }

  &:is(:focus-visible, [data-popup-open]) {
    outline: 2px solid transparent;
    border-color: var(--ring);
    box-shadow: var(--shadow-focus);
  }

  &:is(:disabled, [data-disabled]) {
    opacity: 0.64;
    box-shadow: none;
    cursor: not-allowed;
  }
`;
