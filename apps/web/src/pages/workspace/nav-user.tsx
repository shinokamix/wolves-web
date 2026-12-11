import React from 'react';
import { Menu } from '@base-ui/react/menu';
import { CaretUpDown, SignOut } from '@phosphor-icons/react';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from './sidebar';

export function NavUser({
  userEmail,
  signingOut,
  onSignOut,
}: {
  userEmail: string;
  signingOut: boolean;
  onSignOut: () => void;
}) {
  const { isMobile } = useSidebar();
  const initial = userEmail.trim().charAt(0).toUpperCase();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Menu.Root>
          <Menu.Trigger render={<SidebarMenuButton size="lg" />}>
            <span className="user-mark">{initial}</span>
            <span className="user-copy">
              <span className="user-email">{userEmail}</span>
            </span>
            <CaretUpDown className="user-caret" size={16} />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              data-slot="user-menu-positioner"
              side={isMobile ? 'top' : 'right'}
              align="end"
              sideOffset={4}
            >
              <Menu.Popup data-slot="user-menu">
                <div data-slot="user-menu-card">
                  <span className="user-mark">{initial}</span>
                  <span className="user-copy">
                    <span className="user-email">{userEmail}</span>
                  </span>
                </div>
                <div data-slot="user-menu-sep" />
                <Menu.Item data-slot="user-menu-item" disabled={signingOut} onClick={onSignOut}>
                  <SignOut size={16} />
                  {signingOut ? 'Выходим…' : 'Выйти'}
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
