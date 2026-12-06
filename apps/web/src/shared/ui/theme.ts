export const theme = {
  bg: '#FAFAFA',
  surface: '#FFFFFF',
  subtle: '#F3F3F2',
  border: '#E5E5E5',
  borderStrong: '#D4D4D4',
  text: '#111111',
  textSecondary: '#525252',
  textMuted: '#8A8A8A',
  positive: '#0E7C4B',
  positiveBg: '#ECFDF5',
  warning: '#B45309',
  warningBg: '#FFFBEB',
  danger: '#C62828',
  dangerBg: '#FEF2F2',
  fontSans: "'Onest', system-ui, -apple-system, sans-serif",
  fontMono: "'IBM Plex Mono', ui-monospace, monospace",
  radiusSm: '6px',
  radiusMd: '8px',
} as const;

export type AppTheme = typeof theme;
