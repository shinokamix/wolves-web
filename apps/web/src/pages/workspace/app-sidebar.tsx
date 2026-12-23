import React from 'react';
import { Link } from '@tanstack/react-router';
import { workspaceHome } from '@/shared/config';
import { BrandMark } from '@/shared/ui';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarTrigger,
  useSidebar,
} from './sidebar';
import { NavMain, NavSettings } from './nav-main';

export function AppSidebar() {
  const { open, isMobile, setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader>
        {!isMobile && <SidebarTrigger />}
        {(open || isMobile) && (
          <Link className="wordmark" to={workspaceHome()} onClick={() => setOpenMobile(false)}>
            <BrandMark />
          </Link>
        )}
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarFooter>
        <NavSettings />
      </SidebarFooter>
    </Sidebar>
  );
}
