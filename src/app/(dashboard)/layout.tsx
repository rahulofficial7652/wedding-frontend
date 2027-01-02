"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Navbar } from "@/components/common/Navbar";
import {
  ACCOUNT_INACTIVE_MESSAGE,
  AUTH_ACCOUNT_INACTIVE_EVENT,
  AUTH_UNAUTHORIZED_EVENT,
  clearAuthSession,
  setAuthSession,
} from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import type { AuthUser } from "@/types/auth.types";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const isAlbumDetail = /^\/albums\/[^/]+/.test(pathname ?? "");
  const [authorized, setAuthorized] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let cancelled = false;

    authService
      .getCurrentUser()
      .then((me) => {
        if (cancelled) return;
        const authUser: AuthUser = {
          email: me.email,
          name: me.name,
          role: String(me.role),
        };
        setAuthSession(authUser);
        setUser(authUser);
        setAuthorized(true);
      })
      .catch(() => {
        if (cancelled) return;
        clearAuthSession();
        router.replace("/login");
      });

    const handleUnauthorized = () => {
      toast.error("Your session has expired. Please sign in again.", {
        id: "session-expired",
      });
      router.replace("/login");
    };

    const handleAccountInactive = () => {
      toast.error(ACCOUNT_INACTIVE_MESSAGE, {
        id: "account-inactive",
      });
      router.replace("/login");
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    window.addEventListener(AUTH_ACCOUNT_INACTIVE_EVENT, handleAccountInactive);
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
      window.removeEventListener(
        AUTH_ACCOUNT_INACTIVE_EVENT,
        handleAccountInactive
      );
    };
  }, [router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  return (
    <div className="landing-glow-1 flex min-h-screen flex-col bg-background">
      <Navbar user={user} />
      <main
        className={`mx-auto w-full flex-1 px-4 py-8 sm:px-6 lg:px-8 ${
          isAlbumDetail ? "max-w-none" : "max-w-7xl"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
