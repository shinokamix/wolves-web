import React from 'react';
import { ChartBar, GearSix } from '@phosphor-icons/react';
import { Link, useMatchRoute } from '@tanstack/react-router';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from './sidebar';

const items: {
  title: string;
  to: '/overview' | '/settings';
  icon: typeof ChartBar;
}[] = [
  { title: 'Обзор', to: '/overview', icon: ChartBar },
  { title: 'Настройки', to: '/settings', icon: GearSix },
];

export function NavMain() {
  const matchRoute = useMatchRoute();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Разделы</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <SidebarMenuItem key={item.to}>
              <SidebarMenuButton
                isActive={Boolean(matchRoute({ to: item.to, fuzzy: false }))}
                render={
                  <Link
                    to={item.to}
                    onClick={() => {
                      setOpenMobile(false);
                    }}
                  />
                }
              >
                <Icon size={16} />
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
