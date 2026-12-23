import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import HomePage from '@/pages/home';
import DemoPage from '@/pages/demo';
import AgentPage from '@/pages/agent';
import GuestLayout from '@/pages/guest';
import LoginPage from '@/pages/login';
import NotFoundPage from '@/pages/not-found';
import OverviewPage from '@/pages/overview';
import RegisterPage from '@/pages/register';
import SettingsPage from '@/pages/settings';
import WorkspaceLayout from '@/pages/workspace';
import { authClient } from '@/shared/api/auth-client';
import { agentEnabled, appBase } from '@/shared/config';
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

const demoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/demo',
  component: DemoPage,
});

const registerRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/register',
  component: RegisterPage,
});

const overviewRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/overview',
  component: OverviewPage,
});

const agentRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/agent',
  beforeLoad: () => {
    if (!agentEnabled()) throw redirect({ to: '/overview' });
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
  demoRoute,
  designRoute,
  guestRoute.addChildren([loginRoute, registerRoute]),
  workspaceRoute.addChildren([overviewRoute, agentRoute, settingsRoute]),
]);

export function createAppRouter() {
  return createRouter({
    routeTree,
    basepath: appBase(),
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: NotFoundPage,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter;
  }
}
