import { getConfigValue, getFeatureValue, getNavigationValue } from '@brojs/cli';

export function agentEnabled() {
  const flag = getFeatureValue<boolean | string>('wolves-web', 'ai-agent')?.value;
  return flag === true || flag === 'true';
}

export function appBase() {
  return (getNavigationValue('wolves-web.main') || '/wolves-web').replace(/\/$/, '');
}

export function apiBase() {
  return (getConfigValue('wolves-web.agent') || 'http://localhost:8787').replace(/\/$/, '');
}
