import React, { useLayoutEffect, useState } from 'react';
import { RouterProvider } from '@tanstack/react-router';
import { GlobalStyles } from '@/shared/ui';
import { createAppRouter, type AppRouter } from './router';

export default function App() {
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
    <>
      <GlobalStyles />
      <RouterProvider router={router} />
    </>
  );
}
