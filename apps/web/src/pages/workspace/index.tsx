import React, { useState } from 'react';
import { Global } from '@emotion/react';
import { CaretRight } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, Outlet, useMatches, useNavigate, useRouteContext } from '@tanstack/react-router';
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
          <div data-slot="header-bar">
            <SidebarTrigger />
            <span data-slot="header-sep" aria-hidden="true" />
            <nav data-slot="crumbs" aria-label="Навигационная цепочка">
              <Link to="/overview" data-slot="crumb-parent">
                {shop?.name ?? 'OpenFigures'}
              </Link>
              <CaretRight data-slot="crumb-sep" size={14} aria-hidden="true" />
              {sectionTitle ? <span data-slot="crumb-current">{sectionTitle}</span> : null}
            </nav>
          </div>
        </header>
        <div data-slot="sidebar-page">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
