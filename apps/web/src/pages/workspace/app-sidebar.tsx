import React from 'react';
import { Link } from '@tanstack/react-router';
import { workspaceHome } from '@/shared/config';
import { BrandMark } from '@/shared/ui';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, useSidebar } from './sidebar';
import { NavMain } from './nav-main';
import { NavUser } from './nav-user';

export function AppSidebar({
  userEmail,
  shopName,
  signingOut,
  onSignOut,
}: {
  userEmail: string;
  shopName?: string;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader>
        <Link className="wordmark" to={workspaceHome()} onClick={() => setOpenMobile(false)}>
          <BrandMark />
          <span className="brand-sub">{shopName ?? 'Финансы магазина'}</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarFooter>
        <NavUser userEmail={userEmail} signingOut={signingOut} onSignOut={onSignOut} />
      </SidebarFooter>
    </Sidebar>
  );
}
