import React from 'react';
import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import HomePage from '@/pages/home';
import AgentPage from '@/pages/agent';
import GuestLayout from '@/pages/guest';
import LoginPage from '@/pages/login';
import NotFoundPage from '@/pages/not-found';
import { OverviewPage, ProductsPage } from '@/pages/analytics';
import RegisterPage from '@/pages/register';
import SettingsPage from '@/pages/settings';
import WorkspaceLayout from '@/pages/workspace';
import { authClient } from '@/shared/api/auth-client';
import { appBase, isFeatureEnabled } from '@/shared/config';
import { RouteError } from './route-error';

const rootRoute = createRootRoute({
  component: Outlet,
});

const guestRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_guest',
  component: GuestLayout,
});

const workspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_workspace',
  beforeLoad: async () => {
    const { data, error } = await authClient.getSession();
    if (error) {
      throw new Error('Не удалось проверить сессию', { cause: error });
    }
    const user = data?.user;
    if (!user) {
      throw redirect({ to: '/login' });
    }
    return { user };
  },
  component: WorkspaceLayout,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
});

const loginRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/login',
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/register',
  component: RegisterPage,
});

function analyticsSearch(search: Record<string, unknown>): {
  period?: '7d' | '30d' | '90d' | '180d';
  filter?: 'missing' | 'loss';
} {
  const { period } = search;
  return {
    period:
      period === '7d' || period === '30d' || period === '90d' || period === '180d'
        ? period
        : undefined,
    filter: search.filter === 'missing' || search.filter === 'loss' ? search.filter : undefined,
  };
}

const overviewRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/overview',
  validateSearch: analyticsSearch,
  component: OverviewPage,
});

const productsRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/products',
  validateSearch: analyticsSearch,
  beforeLoad: () => {
    if (!isFeatureEnabled('products')) throw redirect({ to: '/overview' });
  },
  component: ProductsPage,
});

const agentRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/agent',
  beforeLoad: () => {
    if (!isFeatureEnabled('ai-agent')) throw redirect({ to: '/overview' });
  },
  component: AgentPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/settings',
  component: SettingsPage,
});

const designRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/design',
  component: lazyRouteComponent(() => import('@/pages/design')),
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  designRoute,
  guestRoute.addChildren([loginRoute, registerRoute]),
  workspaceRoute.addChildren([overviewRoute, productsRoute, agentRoute, settingsRoute]),
]);

export function createAppRouter() {
  return createRouter({
    routeTree,
    basepath: appBase(),
    defaultErrorComponent: RouteError,
    defaultPendingMs: 300,
    defaultPendingMinMs: 0,
    defaultPendingComponent: () => (
      <div role="status" style={{ textAlign: 'center', marginTop: '40vh', color: 'var(--muted)' }}>
        Загрузка…
      </div>
    ),
    defaultNotFoundComponent: NotFoundPage,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter;
  }
}
