import React from 'react';
import { ChartBar, Package, GearSix, Sparkle } from '@phosphor-icons/react';
import { isFeatureEnabled } from '@/shared/config';
import { Link } from '@tanstack/react-router';
import { SidebarMenu, SidebarMenuItem, useSidebar } from './sidebar';

function NavItem({
  title,
  to,
  icon: Icon,
}: {
  title: string;
  to: '/overview' | '/products' | '/agent' | '/settings';
  icon: typeof ChartBar;
}) {
  const { open, isMobile, setOpenMobile } = useSidebar();
  const analytics = to === '/overview' || to === '/products';
  const compact = !isMobile && !open;

  return (
    <SidebarMenuItem>
      <Link
        data-sidebar="menu-button"
        title={compact ? title : undefined}
        aria-label={compact ? title : undefined}
        to={to}
        search={analytics ? (previous) => ({ period: previous.period }) : undefined}
        activeOptions={{ exact: true, includeSearch: !analytics }}
        onClick={() => setOpenMobile(false)}
      >
        <Icon size={16} />
        {!compact && <span>{title}</span>}
      </Link>
    </SidebarMenuItem>
  );
}

export function NavMain() {
  return (
    <SidebarMenu>
      <NavItem title="Обзор" to="/overview" icon={ChartBar} />
      {isFeatureEnabled('products') && <NavItem title="Товары" to="/products" icon={Package} />}
      {isFeatureEnabled('ai-agent') && <NavItem title="Аналитик" to="/agent" icon={Sparkle} />}
    </SidebarMenu>
  );
}

export function NavSettings() {
  return (
    <SidebarMenu>
      <NavItem title="Настройки" to="/settings" icon={GearSix} />
    </SidebarMenu>
  );
}
