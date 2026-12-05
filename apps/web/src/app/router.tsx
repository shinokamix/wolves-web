import { Outlet, createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import { appBase } from '@/lib/navigation';
import HomePage from '@/pages/home';
import NotFoundPage from '@/pages/not-found';

const rootRoute = createRootRoute({
  component: Outlet,
});

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
});

const routeTree = rootRoute.addChildren([homeRoute]);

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
}
