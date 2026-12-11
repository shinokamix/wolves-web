import React from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { useRender } from '@base-ui/react/use-render';
import { css, Global } from '@emotion/react';
import { SidebarSimple } from '@phosphor-icons/react';

const SIDEBAR_COOKIE = 'sidebar_state';
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const MOBILE_BREAKPOINT = 768;

type SidebarContextValue = {
  open: boolean;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar(): SidebarContextValue {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar должен вызываться внутри SidebarProvider.');
  }
  return context;
}

function readSidebarOpen(): boolean {
  const entry = document.cookie.split('; ').find((part) => part.startsWith(`${SIDEBAR_COOKIE}=`));
  if (!entry) {
    return true;
  }
  return entry.slice(SIDEBAR_COOKIE.length + 1) === 'true';
}

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = React.useState(() => window.innerWidth < MOBILE_BREAKPOINT);

  React.useEffect(() => {
    const media = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const update = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    media.addEventListener('change', update);
    update();
    return () => media.removeEventListener('change', update);
  }, []);

  return isMobile;
}

const sidebarStyles = css`
  :root {
    --sidebar-width: 16rem;
    --sidebar-width-mobile: 18rem;
  }

  [data-slot='sidebar-wrapper'] {
    display: flex;
    width: 100%;
    height: 100svh;
    overflow: hidden;
    background: var(--bg);
    color: var(--text);
  }

  @media (min-width: 768px) {
    [data-slot='sidebar-wrapper'] {
      padding: 8px 8px 8px 0;
      transition: padding-left 200ms linear;
    }

    [data-slot='sidebar-wrapper']:has([data-slot='sidebar'][data-state='collapsed']) {
      padding-left: 8px;
    }

    [data-slot='sidebar-inset'] {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: calc(var(--radius) * 2);
    }
  }

  [data-slot='sidebar'] {
    flex-shrink: 0;
    height: 100%;
    color: var(--text);
  }

  [data-slot='sidebar-gap'] {
    width: var(--sidebar-width);
    height: 100%;
    transition: width 200ms linear;
  }

  [data-slot='sidebar'][data-collapsible='offcanvas'] [data-slot='sidebar-gap'] {
    width: 0;
  }

  [data-slot='sidebar-container'] {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 10;
    display: flex;
    width: var(--sidebar-width);
    padding: 8px;
    transition: left 200ms linear;
  }

  [data-slot='sidebar'][data-collapsible='offcanvas'] [data-slot='sidebar-container'] {
    left: calc(var(--sidebar-width) * -1);
  }

  [data-slot='sidebar-inner'] {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  [data-slot='sidebar-header'],
  [data-slot='sidebar-footer'] {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    gap: 8px;
    padding: 8px;
  }

  [data-slot='sidebar-content'] {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: auto;
  }

  [data-slot='sidebar-group'] {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    padding: 8px;
  }

  [data-slot='sidebar-group-label'] {
    display: flex;
    align-items: center;
    height: 32px;
    padding: 0 8px;
    color: var(--muted);
    font-size: 12px;
    font-weight: 500;
  }

  [data-sidebar='menu'] {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  [data-sidebar='menu-item'] {
    position: relative;
    min-width: 0;
  }

  [data-sidebar='menu-button'] {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    border: none;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text);
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }

  [data-sidebar='menu-button'][data-size='default'] {
    height: 32px;
    padding: 0 8px;
    font-size: 14px;
  }

  [data-sidebar='menu-button'][data-size='lg'] {
    height: 48px;
    padding: 8px;
    font-size: 14px;
  }

  [data-sidebar='menu-button'] svg {
    flex-shrink: 0;
  }

  [data-sidebar='menu-button']:hover,
  [data-sidebar='menu-button'][aria-expanded='true'],
  [data-sidebar='menu-button'][data-active] {
    background: var(--subtle);
  }

  [data-sidebar='menu-button'][data-active] {
    font-weight: 600;
  }

  [data-sidebar='trigger'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    margin-left: -4px;
    padding: 0;
    border: none;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text);
    cursor: pointer;
  }

  [data-sidebar='trigger']:hover {
    background: var(--subtle);
  }

  [data-sidebar='trigger']:focus-visible,
  [data-sidebar='menu-button']:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }

  [data-slot='sidebar-inset'] {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: auto;
    background: var(--surface);
  }

  [data-slot='sidebar-backdrop'] {
    position: fixed;
    z-index: 40;
    inset: 0;
    background: rgba(17, 17, 17, 0.4);
    transition: opacity 150ms linear;
  }

  [data-slot='sidebar-backdrop'][data-starting-style],
  [data-slot='sidebar-backdrop'][data-ending-style] {
    opacity: 0;
  }

  [data-slot='sidebar-sheet'] {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    display: flex;
    width: var(--sidebar-width-mobile);
    max-width: calc(100vw - 48px);
    height: 100%;
    padding: 0;
    outline: none;
    background: var(--bg);
    border-right: 1px solid var(--border);
    transition: left 200ms linear;
  }

  [data-slot='sidebar-sheet'][data-starting-style],
  [data-slot='sidebar-sheet'][data-ending-style] {
    left: calc(var(--sidebar-width-mobile) * -1);
  }

  [data-slot='sidebar-sheet-title'],
  [data-slot='sidebar-sheet-description'],
  [data-slot='sidebar-close'],
  [data-slot='sr-only'] {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    [data-slot='sidebar-wrapper'],
    [data-slot='sidebar-gap'],
    [data-slot='sidebar-container'],
    [data-slot='sidebar-backdrop'],
    [data-slot='sidebar-sheet'] {
      transition: none;
    }
  }
`;

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [open, setOpen] = React.useState(readSidebarOpen);

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((current) => !current);
      return;
    }
    setOpen((current) => !current);
  }, [isMobile]);

  React.useEffect(() => {
    document.cookie = `${SIDEBAR_COOKIE}=${String(open)}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
  }, [open]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'b' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar]);

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      open,
      openMobile,
      setOpenMobile,
      isMobile,
      toggleSidebar,
    }),
    [open, openMobile, isMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>
      <Global styles={sidebarStyles} />
      <div data-slot="sidebar-wrapper">{children}</div>
    </SidebarContext.Provider>
  );
}

export function Sidebar({ children }: { children: React.ReactNode }) {
  const { isMobile, open, openMobile, setOpenMobile } = useSidebar();

  if (isMobile) {
    return (
      <Dialog.Root open={openMobile} onOpenChange={setOpenMobile}>
        <Dialog.Portal>
          <Dialog.Backdrop data-slot="sidebar-backdrop" />
          <Dialog.Popup data-slot="sidebar-sheet">
            <Dialog.Title data-slot="sidebar-sheet-title">Навигация</Dialog.Title>
            <Dialog.Description data-slot="sidebar-sheet-description">
              Разделы приложения
            </Dialog.Description>
            <div data-slot="sidebar-inner" role="navigation" aria-label="Навигация">
              {children}
            </div>
            <Dialog.Close data-slot="sidebar-close">Закрыть</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );
  }

  return (
    <div
      data-slot="sidebar"
      data-state={open ? 'expanded' : 'collapsed'}
      data-collapsible={open ? undefined : 'offcanvas'}
    >
      <div data-slot="sidebar-gap" />
      <div data-slot="sidebar-container">
        <div data-slot="sidebar-inner" role="navigation" aria-label="Навигация">
          {children}
        </div>
      </div>
    </div>
  );
}

export function SidebarTrigger() {
  const { toggleSidebar } = useSidebar();

  return (
    <button type="button" data-sidebar="trigger" onClick={toggleSidebar}>
      <SidebarSimple size={16} />
      <span data-slot="sr-only">Переключить меню</span>
    </button>
  );
}

export function SidebarInset({ children }: { children: React.ReactNode }) {
  return <main data-slot="sidebar-inset">{children}</main>;
}

export function SidebarHeader({ children }: { children: React.ReactNode }) {
  return <div data-slot="sidebar-header">{children}</div>;
}

export function SidebarContent({ children }: { children: React.ReactNode }) {
  return <div data-slot="sidebar-content">{children}</div>;
}

export function SidebarFooter({ children }: { children: React.ReactNode }) {
  return <div data-slot="sidebar-footer">{children}</div>;
}

export function SidebarGroup({ children }: { children: React.ReactNode }) {
  return <div data-slot="sidebar-group">{children}</div>;
}

export function SidebarGroupLabel({ children }: { children: React.ReactNode }) {
  return <div data-slot="sidebar-group-label">{children}</div>;
}

export function SidebarMenu({ children }: { children: React.ReactNode }) {
  return <ul data-sidebar="menu">{children}</ul>;
}

export function SidebarMenuItem({ children }: { children: React.ReactNode }) {
  return <li data-sidebar="menu-item">{children}</li>;
}

type SidebarMenuButtonProps = Omit<useRender.ComponentProps<'button'>, 'ref'> & {
  isActive?: boolean;
  size?: 'default' | 'lg';
};

export const SidebarMenuButton = React.forwardRef<HTMLButtonElement, SidebarMenuButtonProps>(
  function SidebarMenuButton({ render, isActive = false, size = 'default', ...props }, ref) {
    return useRender({
      defaultTagName: 'button',
      render,
      ref,
      props,
      state: {
        sidebar: 'menu-button',
        size,
        active: isActive,
      },
    });
  },
);
