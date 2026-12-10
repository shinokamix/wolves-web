import React, { useLayoutEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
    const nextRouter = createAppRouter();
    setRouter(nextRouter);

    return () => {
      nextRouter.history.destroy();
    };
  }, []);

  if (!router) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GlobalStyles />
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
