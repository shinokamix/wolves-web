import { ConnectionStatus } from './connection-status';
import React, { useLayoutEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Tooltip } from '@base-ui/react/tooltip';
import { RouterProvider } from '@tanstack/react-router';
import { GlobalStyles } from '@/shared/ui';
import { createAppRouter, type AppRouter } from './router';

export default function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );
  const [router, setRouter] = useState<AppRouter | null>(null);

  useLayoutEffect(() => {
    const previousTitle = document.title;
    document.title = 'pulse.';
    const nextRouter = createAppRouter();
    setRouter(nextRouter);

    return () => {
      document.title = previousTitle;
      nextRouter.history.destroy();
    };
  }, []);

  if (!router) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GlobalStyles />
      <ConnectionStatus />
      <Tooltip.Provider delay={200}>
        <RouterProvider router={router} />
      </Tooltip.Provider>
    </QueryClientProvider>
  );
}
