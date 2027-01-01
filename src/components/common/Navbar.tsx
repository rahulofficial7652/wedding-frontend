"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  FolderHeart,
  Heart,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AdminGuideTour,
  GuideButton,
  shouldAutoOpenAdminTour,
} from "@/components/common/AdminGuideTour";
import { CreditPacksDialog } from "@/components/common/CreditPacksDialog";
import { formatAdminDisplayName } from "@/components/common/PhotographySideDecor";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { WALLET_UPDATED_EVENT, getWalletCredits } from "@/lib/credit-wallet";
import { authService } from "@/services/auth.service";
import type { AuthUser } from "@/types/auth.types";

interface NavbarProps {
  user: AuthUser | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [walletCredits, setWalletCredits] = useState<number>(300);
  const [packsOpen, setPacksOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    setWalletCredits(getWalletCredits());
    const syncWallet = () => setWalletCredits(getWalletCredits());
    window.addEventListener(WALLET_UPDATED_EVENT, syncWallet);
    window.addEventListener("storage", syncWallet);
    if (shouldAutoOpenAdminTour()) {
      setTourOpen(true);
    }
    return () => {
      window.removeEventListener(WALLET_UPDATED_EVENT, syncWallet);
      window.removeEventListener("storage", syncWallet);
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
      queryClient.clear();
      toast.success("Signed out");
      router.replace("/");
    } catch {
      queryClient.clear();
      router.replace("/");
    } finally {
      setLoggingOut(false);
    }
  };

  const navItems = [
    // Albums nav link commented out as requested (logo already links to /albums).
    // { href: "/albums", label: "Albums", icon: FolderHeart },
    ...(user?.role === "SUPERADMIN"
      ? [{ href: "/admin", label: "Admin Panel", icon: ShieldCheck }]
      : []),
  ];

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((part) => part[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "P";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="relative flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Camera className="h-4 w-4" />
            </span>
            <span className="font-script text-2xl font-normal tracking-wide">
              Lumière
            </span>
          </Link>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Primary"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center Welcome Greeting + Mini Polaroid Frames on the same line as Day/Night toggle */}
        <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 items-center gap-3 text-xs text-muted-foreground sm:flex md:text-sm">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-rose-500/80" />
            <span>
              Welcome to{" "}
              <span className="font-medium text-foreground">
                {formatAdminDisplayName(user)}
              </span>
            </span>
          </div>

          <div className="pointer-events-auto hidden items-center gap-1.5 lg:flex">
            <div className="-rotate-6 rounded-md border border-border/80 bg-white/90 p-0.5 shadow-xs transition-transform duration-300 hover:-translate-y-0.5 hover:rotate-0 dark:border-stone-800 dark:bg-zinc-900">
              <div className="flex h-5 w-6 items-center justify-center rounded-xs bg-rose-50 dark:bg-rose-950/60">
                <Camera className="h-3 w-3 text-rose-500/85" />
              </div>
            </div>
            <div className="rotate-6 rounded-md border border-border/80 bg-white/90 p-0.5 shadow-xs transition-transform duration-300 hover:-translate-y-0.5 hover:rotate-0 dark:border-stone-800 dark:bg-zinc-900">
              <div className="flex h-5 w-6 items-center justify-center rounded-xs bg-amber-50 dark:bg-amber-950/50">
                <Heart className="h-3 w-3 fill-rose-500/85 text-rose-500/85" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <GuideButton onClick={() => setTourOpen(true)} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-tour="wallet-credits"
            onClick={() => setPacksOpen(true)}
            title="View Credit Packs & Wallet Balance"
            className="hidden h-8 gap-1.5 rounded-full border-emerald-300/80 bg-emerald-50/75 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/80 sm:inline-flex dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300"
          >
            <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="tabular-nums">
              {walletCredits.toLocaleString("en-IN")} Credits
            </span>
          </Button>
          <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />

          <div className="hidden md:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-9 gap-2 rounded-full pl-1.5 pr-3"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground">
                    {initials}
                  </span>
                  <span className="max-w-[140px] truncate text-sm font-medium">
                    {user?.name ?? "Studio"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col gap-0.5">
                    <span className="truncate text-sm font-medium text-foreground">
                      {user?.name ?? "Photographer"}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user?.email ?? ""}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? "Signing out..." : "Sign out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}

            <div className="my-2 h-px bg-border" />

            <div className="flex items-center gap-3 px-3 py-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {user?.name ?? "Photographer"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user?.email ?? ""}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              className="mt-1 w-full justify-start text-destructive hover:text-destructive"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
            >
              <LogOut className="h-4 w-4" />
              {loggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </div>
      ) : null}

      <CreditPacksDialog
        open={packsOpen}
        onOpenChange={setPacksOpen}
        balance={walletCredits}
      />

      <AdminGuideTour open={tourOpen} onOpenChange={setTourOpen} />
    </header>
  );
}
