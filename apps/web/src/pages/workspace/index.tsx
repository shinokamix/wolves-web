import React from 'react';
import { Global } from '@emotion/react';
import { Outlet } from '@tanstack/react-router';
import { AppSidebar } from './app-sidebar';
import { SidebarInset, SidebarProvider } from './sidebar';
import { workspaceStyles } from './styles';

export default function WorkspaceLayout() {
  return (
    <SidebarProvider>
      <Global styles={workspaceStyles} />
      <AppSidebar />
      <SidebarInset>
        <div data-slot="sidebar-page">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
