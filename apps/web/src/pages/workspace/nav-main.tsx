import React from 'react';
import { ChartBar, GearSix, Sparkle } from '@phosphor-icons/react';
import { agentEnabled } from '@/shared/config';
import { Link } from '@tanstack/react-router';
import { SidebarMenu, SidebarMenuItem, useSidebar } from './sidebar';

const items: {
  title: string;
  to: '/overview' | '/agent' | '/settings';
  icon: typeof ChartBar;
}[] = [
  { title: 'Обзор', to: '/overview', icon: ChartBar },
  { title: 'Аналитик', to: '/agent', icon: Sparkle },
  { title: 'Настройки', to: '/settings', icon: GearSix },
];

export function NavMain() {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {items.map((item) => {
        if (item.to === '/agent' && !agentEnabled()) return null;
        const Icon = item.icon;
        return (
          <SidebarMenuItem key={item.to}>
            <Link
              data-sidebar="menu-button"
              data-size="default"
              to={item.to}
              activeOptions={{ exact: true }}
              onClick={() => setOpenMobile(false)}
            >
              <Icon size={16} />
              <span>{item.title}</span>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
