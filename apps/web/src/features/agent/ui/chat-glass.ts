import { css } from '@emotion/react';
import { glassSurface } from '@/shared/ui';

export const chatGlass = css`
  ${glassSurface}
  --surface: color-mix(in srgb, var(--bg) 93%, white);
  --glass-opacity: 80%;
  border-color: rgb(255 255 255 / 5%);
  box-shadow: inset 0 1px rgb(255 255 255 / 3%);
`;
