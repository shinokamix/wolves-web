import { getNavigationValue } from '@brojs/cli';

export function appBase() {
  return (getNavigationValue('wolves-web.main') || '/wolves-web').replace(/\/$/, '');
}

export function appPath(path: string) {
  return `${appBase()}${path}`;
}
