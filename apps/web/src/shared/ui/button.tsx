import React from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import styled from '@emotion/styled';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps extends React.ComponentPropsWithoutRef<typeof BaseButton> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const StyledButton = styled(BaseButton)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: var(--control-height);
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: var(--radius);
  font-size: var(--control-font);
  font-weight: 500;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  svg {
    flex-shrink: 0;
    opacity: 0.8;
  }

  &[data-full-width='true'] {
    width: 100%;
  }

  &[data-variant='primary'] {
    background: var(--text);
    color: var(--surface);
    border-color: var(--text);
    box-shadow:
      0 1px 2px rgb(0 0 0 / 24%),
      inset 0 1px rgb(255 255 255 / 16%);
  }

  &[data-variant='primary']:hover:not([data-disabled]) {
    background: color-mix(in srgb, var(--text) 90%, var(--surface));
  }

  &[data-variant='secondary'] {
    background: var(--surface) padding-box;
    color: var(--text);
    border-color: var(--input);
    box-shadow: var(--shadow-control);
  }

  &[data-variant='ghost'] {
    background: transparent;
    color: var(--muted);
  }

  &[data-variant='secondary']:hover:not([data-disabled]) {
    background-color: var(--bg);
  }

  &[data-variant='ghost']:hover:not([data-disabled]) {
    background: var(--subtle);
    color: var(--text);
  }

  &:active,
  &[data-pressed],
  &[data-disabled] {
    box-shadow: none;
  }

  &[data-disabled] {
    opacity: 0.64;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
  }
`;

export function Button({ variant = 'primary', fullWidth = false, ...props }: ButtonProps) {
  return <StyledButton data-variant={variant} data-full-width={fullWidth} {...props} />;
}
