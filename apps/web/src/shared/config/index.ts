import { getConfigValue, getFeatureValue, getNavigationValue } from '@brojs/cli';
import type features from './features.json';

export function isFeatureEnabled(name: keyof typeof features) {
  const flag = getFeatureValue<boolean | string>('wolves-web', name)?.value;
  return flag === true || flag === 'true';
}

export function workspaceHome() {
  return isFeatureEnabled('ai-agent') ? '/agent' : '/overview';
}

export function appBase() {
  return (getNavigationValue('wolves-web.main') || '/wolves-web').replace(/\/$/, '');
}

export function apiBase() {
  const configuredBase = getConfigValue('wolves-web.agent')?.trim();
  return new URL(configuredBase || '/', window.location.origin).href.replace(/\/+$/, '');
}
