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
import LoginPage from '@/pages/login';
import NotFoundPage from '@/pages/not-found';
import OverviewPage from '@/pages/overview';
import RegisterPage from '@/pages/register';
import SettingsPage from '@/pages/settings';
import WorkspaceLayout from '@/pages/workspace';
import { authClient } from '@/shared/api/auth-client';
import { agentEnabled, appBase, workspaceHome } from '@/shared/config';

async function currentUser() {
  const { data } = await authClient.getSession();
  return data?.user;
}

const rootRoute = createRootRoute({
  component: Outlet,
});

const guestRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_guest',
  beforeLoad: async () => {
    if (await currentUser()) {
      throw redirect({ to: workspaceHome() });
    }
  },
  component: Outlet,
});

const workspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_workspace',
  beforeLoad: async () => {
    const user = await currentUser();
    if (!user) {
      throw redirect({ to: '/login' });
    }
    return { user };
  },
  component: WorkspaceLayout,
});

const homeRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/',
  component: HomePage,
});

const loginRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/login',
  component: LoginPage,
});

const demoRoute = createRoute({
  getParentRoute: () => guestRoute,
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
  staticData: { title: 'Обзор' },
  component: OverviewPage,
});

const agentRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/agent',
  beforeLoad: () => {
    if (!agentEnabled()) throw redirect({ to: '/overview' });
  },
  staticData: { title: 'Аналитик' },
  component: AgentPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => workspaceRoute,
  path: '/settings',
  staticData: { title: 'Настройки' },
  component: SettingsPage,
});

const designRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/design',
  component: lazyRouteComponent(() => import('@/pages/design')),
});

const routeTree = rootRoute.addChildren([
  designRoute,
  guestRoute.addChildren([homeRoute, demoRoute, loginRoute, registerRoute]),
  workspaceRoute.addChildren([overviewRoute, agentRoute, settingsRoute]),
]);

export function createAppRouter() {
  return createRouter({
    routeTree,
    basepath: appBase(),
    defaultNotFoundComponent: NotFoundPage,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter;
  }

  interface StaticDataRouteOption {
    title?: string;
  }
}
