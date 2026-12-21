import { css } from '@emotion/react';

export const popupMotion = css`
  @media (prefers-reduced-motion: no-preference) {
    transform-origin: var(--transform-origin);
    transition:
      opacity var(--motion-quick),
      transform var(--motion-enter);
    &[data-starting-style],
    &[data-ending-style] {
      opacity: 0;
      transform: scale(0.97);
    }
    &[data-ending-style] {
      transition:
        opacity var(--motion-quick),
        transform var(--motion-quick);
    }
    &[data-instant] {
      transition: none;
    }
  }
`;
