import React from 'react';
import { useIsMobile } from '@/shared/lib/use-is-mobile';
import { Dialog } from '@base-ui/react/dialog';
import { useLocation } from '@tanstack/react-router';
import { css, Global } from '@emotion/react';
import { SidebarSimple, X } from '@phosphor-icons/react';

const SIDEBAR_COOKIE = 'sidebar_state';
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

type SidebarContextValue = {
  open: boolean;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
  triggerRef: React.RefObject<HTMLButtonElement>;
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

const sidebarStyles = css`
  :root {
    --sidebar-width: 16rem;
    --sidebar-width-mobile: 18rem;
  }

  [data-slot='sidebar-wrapper'] {
    display: flex;
    width: 100%;
    height: 100dvh;
    overflow: hidden;
    background: var(--bg);
    color: var(--text);
  }

  @media (min-width: 768px) {
    [data-slot='sidebar-wrapper'] > [data-slot='sidebar-inner'] {
      flex: none;
      width: var(--sidebar-width);
      border-right: 1px solid var(--border);
    }
  }

  [data-slot='sidebar-inner'] {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  [data-slot='sidebar-wrapper'] > [data-compact='true'] {
    width: 61px;
  }

  [data-compact='true'] [data-sidebar='menu-button'] {
    justify-content: center;
    padding: 0;
  }

  [data-slot='sidebar-header'],
  [data-slot='sidebar-footer'] {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    padding: 12px 8px;
  }

  [data-slot='sidebar-header'] {
    padding-block: 4px;
    min-height: 52px;
  }

  [data-slot='sidebar-content'] {
    flex: 1;
    overflow: auto;
    padding: 8px;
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
    gap: 10px;
    width: 100%;
    border: none;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    cursor: pointer;

    height: 32px;
    padding: 0 10px;
    font-size: 13px;
  }

  [data-sidebar='menu-button'] svg {
    flex-shrink: 0;
  }

  [data-sidebar='menu-button'][aria-current='page'] {
    color: var(--text);
    background: var(--input);
  }

  [data-sidebar='trigger'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    padding: 0;
    border: none;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text);
    cursor: pointer;
  }

  @media (hover: hover) {
    [data-sidebar='menu-button']:not([aria-current='page']):hover,
    [data-sidebar='trigger']:hover {
      color: var(--text);
      background: var(--subtle);
    }
  }
  @media (pointer: coarse) {
    [data-sidebar='menu-button'] {
      height: 44px;
    }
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
    background: var(--bg);
  }

  @media (max-width: 767px) {
    [data-slot='sidebar-wrapper'] {
      flex-direction: column;
    }

    [data-slot='sidebar-mobile-header'] {
      display: flex;
      flex: none;
      padding: calc(2px + env(safe-area-inset-top)) 8px 2px;
      border-bottom: 1px solid var(--border);
    }
  }

  [data-slot='sidebar-backdrop'] {
    position: fixed;
    z-index: 40;
    inset: 0;
    background: rgba(17, 17, 17, 0.4);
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
  }

  [data-slot='sidebar-sheet'] [data-slot='sidebar-header'] {
    padding-left: 52px;
  }
  [data-slot='sidebar-close'] {
    position: absolute;
    top: 4px;
    left: 8px;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    background: transparent;
    border: none;
    border-radius: var(--radius);
    color: var(--text);
    cursor: pointer;
  }
  [data-slot='sidebar-close']:focus-visible {
    outline: 2px solid var(--ring);
  }
  [data-slot='sidebar-sheet-title'],
  [data-slot='sidebar-sheet-description'],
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
`;

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);
  const [open, setOpen] = React.useState(readSidebarOpen);

  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const toggleSidebar = React.useCallback(() => {
    if (isMobile) setOpenMobile((current) => !current);
    else setOpen((current) => !current);
  }, [isMobile]);

  React.useEffect(() => {
    document.cookie = `${SIDEBAR_COOKIE}=${String(open)}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
  }, [open]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.code === 'KeyB' &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        !event.repeat &&
        !(
          event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.matches('input,textarea,select'))
        ) &&
        !event.defaultPrevented
      ) {
        event.preventDefault();
        if (!isMobile && open && document.activeElement?.closest('[data-slot="sidebar-inner"]')) {
          triggerRef.current?.focus();
        }
        toggleSidebar();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSidebar, open, isMobile]);

  const value = React.useMemo<SidebarContextValue>(
    () => ({
      open,
      openMobile,
      setOpenMobile,
      isMobile,
      toggleSidebar,
      triggerRef,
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
  const navigation = (
    <nav data-slot="sidebar-inner" data-compact={!isMobile && !open} aria-label="Навигация">
      {children}
    </nav>
  );
  if (!isMobile) return navigation;

  return (
    <Dialog.Root open={openMobile} onOpenChange={setOpenMobile}>
      <Dialog.Portal>
        <Dialog.Backdrop data-slot="sidebar-backdrop" />
        <Dialog.Popup data-slot="sidebar-sheet">
          <Dialog.Title data-slot="sidebar-sheet-title">Навигация</Dialog.Title>
          <Dialog.Description data-slot="sidebar-sheet-description">
            Разделы приложения
          </Dialog.Description>
          {navigation}
          <Dialog.Close data-slot="sidebar-close" aria-label="Закрыть меню">
            <X size={18} />
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function SidebarTrigger() {
  const { toggleSidebar, open, openMobile, isMobile, triggerRef } = useSidebar();

  return (
    <button
      type="button"
      data-sidebar="trigger"
      aria-expanded={isMobile ? openMobile : open}
      ref={triggerRef}
      onClick={toggleSidebar}
    >
      <SidebarSimple size={16} />
      <span data-slot="sr-only">Переключить меню</span>
    </button>
  );
}

export function SidebarInset({ children }: { children: React.ReactNode }) {
  const { isMobile } = useSidebar();
  const pathname = useLocation({ select: (location) => location.pathname });
  const content = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    if (isMobile) content.current?.scrollTo(0, 0);
  }, [isMobile, pathname]);
  return (
    <>
      {isMobile && (
        <header data-slot="sidebar-mobile-header">
          <SidebarTrigger />
        </header>
      )}
      <main ref={content} data-slot="sidebar-inset">
        {children}
      </main>
    </>
  );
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

export function SidebarMenu({ children }: { children: React.ReactNode }) {
  return <ul data-sidebar="menu">{children}</ul>;
}

export function SidebarMenuItem({ children }: { children: React.ReactNode }) {
  return <li data-sidebar="menu-item">{children}</li>;
}
