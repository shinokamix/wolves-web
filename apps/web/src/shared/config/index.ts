import { getConfigValue, getFeatureValue, getNavigationValue } from '@brojs/cli';

export function agentEnabled() {
  const flag = getFeatureValue<boolean | string>('wolves-web', 'ai-agent')?.value;
  return flag === true || flag === 'true';
}

export function workspaceHome() {
  return agentEnabled() ? '/agent' : '/overview';
}

export function appBase() {
  return (getNavigationValue('wolves-web.main') || '/wolves-web').replace(/\/$/, '');
}

export function apiBase() {
  const configuredBase = getConfigValue('wolves-web.agent')?.trim();
  return new URL(configuredBase || '/', window.location.origin).href.replace(/\/+$/, '');
}
