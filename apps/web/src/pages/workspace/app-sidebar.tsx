import React from 'react';
import { Link } from '@tanstack/react-router';
import { BrandMark } from '@/shared/ui';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from './sidebar';
import { NavMain } from './nav-main';
import { NavUser } from './nav-user';

export function AppSidebar({
  userEmail,
  shopName,
  signingOut,
  onSignOut,
}: {
  userEmail: string;
  shopName?: string | null;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  const { setOpenMobile } = useSidebar();
  const title = shopName ?? 'OpenFigures';

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={
                <Link
                  to="/overview"
                  onClick={() => {
                    setOpenMobile(false);
                  }}
                />
              }
            >
              <span className="brand-mark">
                <BrandMark size={23} />
              </span>
              <span className="brand-meta">
                <span className="brand-name">{title}</span>
                <span className="brand-sub">{shopName ? 'Wildberries' : 'Финансы WB'}</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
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
