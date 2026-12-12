import { css } from '@emotion/react';

export const glassSurface = css`
  --glass-blur: 16px;
  --glass-opacity: 62%;
  --glass-saturation: 1.08;
  color: var(--text);
  background: var(--surface);
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-top-color: color-mix(in srgb, currentColor 42%, transparent);

  @supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
    @media not (prefers-reduced-transparency: reduce) {
      background: color-mix(in srgb, var(--surface) var(--glass-opacity), transparent);
      backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation));
    }
  }
`;
