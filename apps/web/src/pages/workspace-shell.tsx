import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useShopQuery } from '@/features/shop';
import { authClient } from '@/shared/api/auth-client';
import { AppShell, type NavSection } from '@/shared/ui';

export interface WorkspaceShellProps {
  activeSection: NavSection;
  children: React.ReactNode;
}

export function WorkspaceShell({ activeSection, children }: WorkspaceShellProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: session, isPending } = authClient.useSession();
  const [signingOut, setSigningOut] = useState(false);

  const isAuthenticated = Boolean(session?.user);
  const { data: shop } = useShopQuery(isAuthenticated);

  useEffect(() => {
    if (!isPending && !session?.user) {
      void navigate({ to: '/login', replace: true });
    }
  }, [isPending, navigate, session]);

  if (isPending || !session?.user) {
    return null;
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      queryClient.clear();
      await navigate({ to: '/', replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <AppShell
      activeSection={activeSection}
      userEmail={session.user.email}
      shopName={shop?.name}
      signingOut={signingOut}
      onSignOut={() => {
        void handleSignOut();
      }}
    >
      {children}
    </AppShell>
  );
}
