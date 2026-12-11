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
  height: 36px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;

  &[data-full-width='true'] {
    width: 100%;
  }

  &[data-variant='primary'] {
    background: var(--text);
    color: var(--surface);
    border-color: var(--text);
  }

  &[data-variant='primary']:hover:not([data-disabled]) {
    background: #262626;
  }

  &[data-variant='secondary'] {
    background: var(--surface);
    color: var(--text);
    border-color: var(--border);
  }

  &[data-variant='ghost'] {
    background: transparent;
    color: var(--muted);
  }

  &[data-variant='secondary']:hover:not([data-disabled]),
  &[data-variant='ghost']:hover:not([data-disabled]) {
    background: var(--subtle);
    color: var(--text);
  }

  &[data-disabled] {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
`;

export function Button({ variant = 'primary', fullWidth = false, ...props }: ButtonProps) {
  return <StyledButton data-variant={variant} data-full-width={fullWidth} {...props} />;
}
