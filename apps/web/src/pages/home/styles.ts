import styled from '@emotion/styled';
import { subtleGlassSurface } from '@/shared/ui';

export const Landing = styled.div`
  --gutter: clamp(20px, 6vw, 112px);
  --space: clamp(72px, 9vw, 168px);
  background: var(--bg);
  font-size: clamp(16px, 1.22vw, 20px);
  letter-spacing: -0.02em;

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
  .menu,
  .steps button,
  .choices button {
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
  .login,
  .start {
    height: 40px;
    padding-inline: 22px;
    border-radius: 100px;
    font-size: 15px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 24px;
  }
  header {
    ${subtleGlassSurface}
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
  @media (hover: hover) {
    nav a:hover {
      text-decoration: underline;
      text-underline-offset: 5px;
    }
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
    font-size: clamp(36px, 7.65vw, 140px);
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
  .section,
  .story {
    padding-block: var(--space);
  }
  .story {
    display: grid;
    grid-template-columns: minmax(0, 55fr) minmax(0, 40fr);
    grid-template-areas:
      'summary steps'
      'note steps';
    column-gap: 5%;
    row-gap: clamp(28px, 3vw, 52px);
    justify-content: space-between;
    color: var(--muted);
  }
  .story-summary {
    grid-area: summary;
  }
  .story strong,
  .amount,
  .steps {
    color: var(--text);
  }
  .story strong,
  .amount,
  .calculation,
  .step-amount,
  .plans strong {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .amount {
    margin: 28px 0 8px;
    font-size: clamp(36px, calc(24px + 6.5vw), 154px);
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
    grid-area: steps;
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
  .story-note {
    grid-area: note;
    max-width: 24em;
  }
  .features,
  .faq,
  .intro {
    display: grid;
    grid-template-columns: minmax(0, 42fr) minmax(0, 50fr);
    column-gap: 8%;
    row-gap: clamp(24px, 3vw, 40px);
  }
  .features {
    align-items: center;
  }
  .features p,
  .intro p,
  .faq details p,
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
    margin-top: clamp(24px, 3vw, 40px);
  }
  .choices > div,
  .faq details {
    border-bottom: 1px solid var(--border);
  }
  .choices button,
  .faq summary {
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
  .choices [aria-expanded='false'] {
    color: var(--muted);
  }
  .choices [aria-expanded='false'] svg {
    visibility: hidden;
  }
  @media (hover: hover) {
    .choices [aria-expanded='false']:hover {
      color: var(--text);
      svg {
        visibility: visible;
      }
    }
  }
  .choices p,
  .faq details p {
    padding-bottom: 24px;
  }
  @media (hover: hover) {
    .faq summary:hover {
      color: var(--muted);
    }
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
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: clamp(48px, 6vw, 96px);
    font-size: clamp(15px, 1.12vw, 18px);
  }
  .plans article {
    padding-right: clamp(16px, 2vw, 32px);
  }
  .plans article + article {
    border-left: 1px solid var(--border);
    padding-left: clamp(16px, 2vw, 32px);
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
  .plans ul {
    padding: 0;
  }
  .plans li {
    display: flex;
    gap: 10px;
    margin-top: 13px;
  }
  .plans li svg {
    margin-top: 0.24em;
  }
  .plans li svg,
  .faq summary svg {
    flex-shrink: 0;
  }
  .faq summary {
    list-style: none;
  }
  .faq summary::-webkit-details-marker {
    display: none;
  }
  .faq details[open] svg {
    rotate: 45deg;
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
      font-size: 21px;
    }
    .login {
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
    .story {
      grid-template-areas: 'summary' 'steps' 'note';
    }
    .feature-media {
      max-height: 60svh;
      width: 100%;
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
    .steps {
      font-size: 14px;
    }
  }
`;
