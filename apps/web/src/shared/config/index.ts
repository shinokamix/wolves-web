import { getConfigValue, getNavigationValue } from '@brojs/cli';

export function appBase() {
  return (getNavigationValue('wolves-web.main') || '/wolves-web').replace(/\/$/, '');
}

export function apiBase() {
  return (getConfigValue('wolves-web.agent') || 'http://localhost:8787').replace(/\/$/, '');
}
