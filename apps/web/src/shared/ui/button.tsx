import React from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import styled from '@emotion/styled';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends React.ComponentPropsWithoutRef<typeof BaseButton> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
}

const StyledButton = styled(BaseButton)`
  &[data-loading] {
    position: relative;
    cursor: progress;
    opacity: 1;
    & > span {
      display: inline-flex;
      gap: 8px;
      align-items: center;
      opacity: 0;
    }
    &::before {
      content: '';
      position: absolute;
      width: 15px;
      height: 15px;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      @media (prefers-reduced-motion: no-preference) {
        animation: button-spin 700ms linear infinite;
      }
    }
  }
  @keyframes button-spin {
    to {
      transform: rotate(360deg);
    }
  }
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
  @media (prefers-reduced-motion: no-preference) {
    &[data-variant='primary']:not(:focus-visible) {
      transition: scale var(--motion-quick);
    }
    &[data-variant='primary']:active:not([data-disabled], :focus-visible, [aria-busy='true']) {
      scale: 0.98;
    }
  }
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

  &[data-variant='secondary'] {
    background: color-mix(in srgb, var(--input) 32%, transparent);
    color: var(--text);
    border-color: var(--input);
    box-shadow: var(--shadow-control);
  }

  &[data-variant='ghost'] {
    background: transparent;
    color: var(--muted);
  }

  &[data-variant='secondary'][data-pressed] {
    background-color: var(--input);
  }
  @media (hover: hover) {
    &[data-variant='primary']:hover:not([data-disabled]) {
      background: color-mix(in srgb, var(--text) 90%, var(--surface));
    }
    &[data-variant='secondary']:hover:not([data-disabled]) {
      background-color: var(--input);
    }
    &[data-variant='ghost']:hover:not([data-disabled]) {
      background: var(--subtle);
      color: var(--text);
    }
  }
  @media (pointer: coarse) {
    position: relative;
    &::after {
      content: '';
      position: absolute;
      inset: -4px 0;
    }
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

export function Button({
  variant = 'primary',
  fullWidth = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <StyledButton
      data-variant={variant}
      data-full-width={fullWidth}
      {...props}
      disabled={disabled || loading}
      data-loading={loading || undefined}
      aria-busy={loading || props['aria-busy']}
    >
      {loading ? <span>{children}</span> : children}
    </StyledButton>
  );
}
