import styled from '@emotion/styled';
import { glassSurface } from '@/shared/ui';

export const Landing = styled.div`
  --gutter: clamp(20px, 6vw, 112px);
  --space: clamp(72px, 9vw, 168px);
  background: var(--surface);
  font-size: clamp(16px, 1.22vw, 20px);
  letter-spacing: -0.02em;

  .dark,
  .play {
    --text: #fff;
    --surface: #000;
    --muted: #bbb;
    --border: #333;
    color: var(--text);
    background: var(--surface);
  }
  .glass {
    ${glassSurface}
  }
  .content {
    width: min(100% - 2 * var(--gutter), 1560px);
    margin-inline: auto;
  }
  section {
    scroll-margin-top: 80px;
  }
  h1,
  h2,
  h3,
  p,
  dl,
  dd,
  ul {
    margin: 0;
  }
  h1,
  h2,
  h3,
  strong {
    font-weight: 500;
  }
  h1,
  h2 {
    line-height: 1.02;
    letter-spacing: -0.065em;
  }
  h2 {
    font-size: clamp(44px, 5.5vw, 96px);
  }
  a:not([data-variant]) {
    color: inherit;
    text-decoration: none;
  }
  button {
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  &:focus-visible,
  & :focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 4px;
  }
  [data-variant='primary'] {
    height: 40px;
    padding-inline: 22px;
    border-radius: 100px;
    font-size: 15px;
  }
  .dark [data-variant='primary']:hover:not([data-disabled]) {
    background: var(--border);
    color: var(--text);
  }
  .brand,
  .footer-links a,
  .demo-link,
  .play {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .brand {
    font-size: 21px;
    font-weight: 600;
    letter-spacing: -0.055em;
  }
  .brand svg {
    width: 1.26em;
    height: 1.26em;
  }
  header {
    position: fixed;
    z-index: 3;
    inset: 20px 0 auto;
    margin-inline: auto;
    width: min(960px, 94%);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 10px 9px 24px;
    border-radius: 32px;
    font-size: 14px;
  }
  nav {
    display: flex;
    gap: clamp(18px, 2.2vw, 36px);
  }
  nav a {
    padding-block: 10px;
  }
  nav a:hover,
  .footer-links a:hover {
    text-decoration: underline;
    text-underline-offset: 5px;
  }
  .menu {
    display: none;
  }
  .cinematic {
    position: relative;
    display: flex;
    align-items: end;
    padding-block: 154px clamp(56px, 9svh, 120px);
    min-height: 100svh;
  }
  .cinematic .content {
    position: relative;
    z-index: 1;
  }
  .cinematic h1,
  .cinematic h2 {
    font-size: clamp(54px, 7.65vw, 140px);
    line-height: 0.96;
  }
  .hero p {
    margin-top: 24px;
    font-size: clamp(18px, 1.6vw, 26px);
    line-height: 1.3;
    text-wrap: balance;
  }
  .cinematic .start {
    margin-top: 36px;
    height: 58px;
    gap: 18px;
    padding-inline: 26px;
    font-size: 17px;
  }
  .film {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cinematic .film {
    opacity: 0.64;
  }
  @media (min-width: 701px) {
    .hero .film {
      object-position: 68% center;
    }
  }
  .play {
    position: absolute;
    z-index: 2;
    right: 20px;
    bottom: 20px;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 50%;
  }
  .cinematic .play {
    right: max(var(--gutter), (100% - 1560px) / 2);
    bottom: calc(clamp(56px, 9svh, 120px) + 6px);
  }
  .play:hover {
    background: var(--surface);
  }
  .section,
  .story {
    padding-block: var(--space);
  }
  .story {
    display: grid;
    grid-template-columns: 55% 40%;
    justify-content: space-between;
    color: var(--muted);
  }
  .story strong,
  .amount,
  .steps {
    color: var(--text);
  }
  .story strong,
  .amount,
  .calculation,
  .steps button span:last-child,
  .plans strong {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .amount {
    margin: 28px 0 8px;
    font-size: min(8.7vw, 154px);
  }
  @keyframes payout-fade {
    from {
      opacity: 0.55;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .amount span {
      animation: payout-fade 220ms ease-out;
    }
    .steps button {
      transition: color 220ms;
    }
  }
  .steps {
    grid-area: 1 / 2 / 5;
    align-self: center;
  }
  .steps button {
    display: flex;
    width: 100%;
    text-align: left;
    letter-spacing: inherit;
    justify-content: space-between;
    gap: 12px;
    padding-block: 16px;
    border-bottom: 1px solid var(--border);
  }
  .steps button:last-child {
    border: none;
  }
  .steps button[aria-pressed='true'] {
    font-weight: 500;
  }
  .story [data-applied='false'] {
    color: var(--muted);
  }
  .story p:last-child {
    max-width: 24em;
    margin-top: 52px;
  }
  .features,
  .faq,
  .intro {
    display: grid;
    grid-template-columns: 42% 50%;
    justify-content: space-between;
  }
  .features {
    align-items: center;
  }
  .features p,
  .intro p,
  details p,
  .plans p {
    color: var(--muted);
    max-width: 34em;
  }
  .features h2 + p {
    margin-top: 24px;
    max-width: 22em;
  }
  .feature-media {
    position: relative;
    aspect-ratio: 640/716;
    max-height: 790px;
    background: var(--subtle);
    border-radius: 20px;
    overflow: hidden;
  }
  .choices {
    margin-block: 40px;
  }
  .choices > div,
  details {
    border-bottom: 1px solid var(--border);
  }
  .choices button,
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: left;
    gap: 12px;
    width: 100%;
    cursor: pointer;
    padding-block: 21px;
    font-size: clamp(18px, 1.6vw, 25px);
    letter-spacing: -0.03em;
    line-height: 1.25;
  }
  .choices [aria-expanded='false']:not(:hover) {
    color: var(--muted);
  }
  .choices [aria-expanded='false']:not(:hover) svg {
    visibility: hidden;
  }
  .choices p,
  details p {
    padding-bottom: 24px;
  }
  .demo-link {
    font-weight: 500;
    border-bottom: 1px solid;
    padding-bottom: 3px;
  }
  .demo-link:hover,
  summary:hover {
    color: var(--muted);
  }
  .pricing,
  .faq {
    border-top: 1px solid var(--border);
  }
  .intro {
    align-items: center;
  }
  .intro p {
    max-width: 24em;
  }
  .plans {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin-top: clamp(48px, 6vw, 96px);
    font-size: clamp(15px, 1.12vw, 18px);
  }
  .plans article {
    padding-right: 2vw;
  }
  .plans article + article {
    border-left: 1px solid var(--border);
    padding-left: 3vw;
  }
  .plans article:last-child {
    padding-right: 0;
  }
  .plans h3 {
    font-size: clamp(23px, 2vw, 32px);
    letter-spacing: -0.04em;
  }
  .plans p {
    margin: 18px 0 32px;
  }
  .plans strong {
    color: var(--text);
    font-size: clamp(36px, 3.35vw, 58px);
    letter-spacing: -0.055em;
    line-height: 1.1;
  }
  ul {
    padding: 0;
  }
  li {
    display: flex;
    gap: 10px;
    margin-top: 13px;
  }
  li svg {
    margin-top: 0.24em;
  }
  li svg,
  summary svg {
    flex-shrink: 0;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  details[open] svg {
    rotate: 45deg;
  }
  .finish {
    min-height: 82svh;
  }
  footer .content {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 32px;
    padding-block: 32px;
  }
  .footer-links {
    display: flex;
    align-items: center;
    gap: 28px;
    font-size: 15px;
  }
  .footer-links a {
    min-height: 44px;
  }
  .footer-links a:last-child {
    margin-left: 20px;
    color: var(--muted);
  }

  @media (max-width: 900px) {
    header {
      top: 12px;
      padding: 7px 10px 7px 17px;
      display: grid;
      grid-template-columns: 1fr auto auto;
      column-gap: 8px;
    }
    header .brand {
      font-size: 18px;
      gap: 5px;
    }
    header [data-variant='primary'] {
      font-size: 14px;
      padding-inline: 16px;
      height: 36px;
    }
    .menu {
      display: grid;
      place-content: center;
      grid-area: 1 / 3;
      width: 40px;
      height: 40px;
    }
    nav {
      display: none;
    }
    header[data-open='true'] {
      --glass-opacity: 85%;
    }
    header[data-open='true'] nav {
      grid-area: 2 / 1 / auto / -1;
      display: grid;
      gap: 0;
      font-size: 18px;
      padding: 12px 6px;
    }
    .features,
    .story,
    .faq,
    .intro,
    .plans {
      grid-template-columns: 100%;
    }
    .amount {
      font-size: 15vw;
    }
    .steps {
      grid-area: auto;
      margin-top: 24px;
    }
    .story p:last-child {
      margin-top: 28px;
    }
    .feature-media {
      margin-top: 40px;
      max-height: 60svh;
      width: 100%;
    }
    .intro,
    .faq {
      gap: 24px;
    }
    .plans article {
      padding: 0;
    }
    .plans article + article {
      margin-top: 32px;
      padding: 32px 0 0;
      border-left: none;
      border-top: 1px solid var(--border);
    }
    .plans p {
      margin: 8px 0 20px;
    }
  }

  @media (max-width: 650px) {
    .cinematic {
      padding-block: 210px 44px;
    }
    .cinematic h1,
    .cinematic h2 {
      font-size: 11.6vw;
      line-height: 1.02;
    }
    .hero p {
      margin-top: 16px;
      font-size: 17px;
    }
    .cinematic .start {
      margin-top: 26px;
      height: 50px;
      padding-inline: 18px;
      font-size: 15px;
      gap: 10px;
    }
    .cinematic .play {
      bottom: 46px;
    }
    .story dl {
      font-size: 14px;
    }
    .choices {
      margin-block: 24px;
    }
  }
  @media (max-width: 560px) {
    footer .content {
      padding-block: 24px 12px;
    }
    .footer-links {
      width: 100%;
      gap: 18px;
      border-top: 1px solid var(--border);
      padding-top: 4px;
    }
    .footer-links a:last-child {
      margin-left: auto;
    }
  }
`;
