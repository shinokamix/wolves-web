import React from 'react';
import { Navigate, Outlet } from '@tanstack/react-router';
import { authClient } from '@/shared/api/auth-client';
import { workspaceHome } from '@/shared/config';

export default function GuestLayout() {
  const { data: session, error, isPending } = authClient.useSession();

  if (session?.user && !error && !isPending) {
    return <Navigate to={workspaceHome()} replace />;
  }

  return <Outlet />;
}
