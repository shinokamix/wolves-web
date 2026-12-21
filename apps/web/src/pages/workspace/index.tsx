import React, { useState } from 'react';
import { Global } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { Outlet, useMatches, useNavigate, useRouteContext } from '@tanstack/react-router';
import { useShopQuery } from '@/features/shop';
import { authClient } from '@/shared/api/auth-client';
import { AppSidebar } from './app-sidebar';
import { SidebarInset, SidebarProvider, SidebarTrigger } from './sidebar';
import { workspaceStyles } from './styles';

export default function WorkspaceLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const matches = useMatches();
  const { user } = useRouteContext({ from: '/_workspace' });
  const [signingOut, setSigningOut] = useState(false);
  const sectionTitle = matches[matches.length - 1]?.staticData.title;
  const { data: shop } = useShopQuery(true);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      queryClient.clear();
      await navigate({ to: '/', replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SidebarProvider>
      <Global styles={workspaceStyles} />
      <AppSidebar
        userEmail={user.email}
        shopName={shop?.name}
        signingOut={signingOut}
        onSignOut={() => {
          void handleSignOut();
        }}
      />
      <SidebarInset>
        <header>
          <SidebarTrigger />
          <span>{sectionTitle}</span>
        </header>
        <div data-slot="sidebar-page">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
