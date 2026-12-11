import React from 'react';
import { ChartBar, GearSix, Sparkle } from '@phosphor-icons/react';
import { agentEnabled } from '@/shared/config';
import { Link, useMatchRoute } from '@tanstack/react-router';
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from './sidebar';

const items: {
  title: string;
  to: '/overview' | '/agent' | '/settings';
  icon: typeof ChartBar;
}[] = [
  { title: 'Обзор', to: '/overview', icon: ChartBar },
  { title: 'AI-аналитик', to: '/agent', icon: Sparkle },
  { title: 'Настройки', to: '/settings', icon: GearSix },
];

export function NavMain() {
  const matchRoute = useMatchRoute();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarGroup>
      <SidebarMenu>
        {items.map((item) => {
          if (item.to === '/agent' && !agentEnabled()) return null;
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
