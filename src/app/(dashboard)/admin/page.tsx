"use client";

import {
  FolderHeart,
  HardDrive,
  Loader2,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AddPhotographerDialog } from "@/components/admin/AddPhotographerDialog";
import { EditUserPlanDialog } from "@/components/admin/EditUserPlanDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { PhotographySideDecor } from "@/components/common/PhotographySideDecor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminStats,
  useAdminUsers,
  useUpdateUserStatus,
} from "@/hooks/useAdmin";
import { getErrorMessage } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import {
  CREDIT_PACKS,
  WALLET_UPDATED_EVENT,
  addWalletCredits,
  getWalletCredits,
} from "@/lib/credit-wallet";
import { formatDate } from "@/lib/utils";
import type { AdminUserDTO } from "@/types/admin.types";

function formatStorageMb(mb: number | null | undefined): string {
  if (mb == null || mb <= 0) return "0 MB";
  if (mb >= 1024) {
    const gb = Number((mb / 1024).toFixed(2));
    return `${gb} GB`;
  }
  return `${Number(mb.toFixed(1))} MB`;
}

function formatMbValue(mb: number | null | undefined): string {
  if (mb == null || mb <= 0) return "0";
  return String(Number(mb.toFixed(1)));
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [currentUserEmail, setCurrentUserEmail] = useState<string>("");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserDTO | null>(null);
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(300);

  useEffect(() => {
    setWalletBalance(getWalletCredits());
    const sync = () => setWalletBalance(getWalletCredits());
    window.addEventListener(WALLET_UPDATED_EVENT, sync);
    return () => window.removeEventListener(WALLET_UPDATED_EVENT, sync);
  }, []);

  useEffect(() => {
    let cancelled = false;

    authService
      .getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        if (user.role !== "SUPERADMIN") {
          router.replace("/albums");
          return;
        }
        setCurrentUserEmail(user.email);
        setAuthorized(true);
      })
      .catch(() => {
        if (cancelled) return;
        router.replace("/login");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
  } = useAdminStats(authorized);

  const {
    data: users,
    isLoading: usersLoading,
    isFetching: usersFetching,
    isError: usersError,
    error: usersErrorObj,
    refetch: refetchUsers,
  } = useAdminUsers(debouncedSearch, authorized);

  const statusMutation = useUpdateUserStatus();

  const handleToggleStatus = async (user: AdminUserDTO) => {
    setTogglingUserId(user.id);
    try {
      await statusMutation.mutateAsync({
        userId: user.id,
        active: !user.active,
      });
    } finally {
      setTogglingUserId(null);
    }
  };

  if (!authorized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Photographers",
      value: stats ? String(stats.totalUsers) : "—",
      icon: Users,
    },
    {
      label: "Active Accounts",
      value: stats ? String(stats.activeUsers) : "—",
      icon: UserCheck,
    },
    {
      label: "Total Albums",
      value: stats ? String(stats.totalAlbums) : "—",
      icon: FolderHeart,
    },
    {
      label: "Total Storage Used",
      value: stats ? formatStorageMb(stats.totalStorageMb) : "—",
      icon: HardDrive,
    },
  ];

  return (
    <div className="space-y-8">
      <PhotographySideDecor />
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Super Admin
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Photographer Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Approve accounts, manage storage and album limits, and track plan
            expirations.
          </p>
        </div>

        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Photographer
        </Button>
      </div>

      {/* 4 Summary Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label}>
              <CardContent className="flex items-center justify-between p-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {card.label}
                  </p>
                  {statsLoading ? (
                    <Skeleton className="h-7 w-20" />
                  ) : (
                    <p className="text-2xl font-semibold tracking-tight text-foreground">
                      {statsError ? "—" : card.value}
                    </p>
                  )}
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Studio Credit Packs Manual Top-Up (Admin Only) */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Wallet className="h-3.5 w-3.5" />
              Studio Wallet Credits (Pay Per Client-Selected Photo)
            </p>
            <p className="text-sm text-muted-foreground">
              Available Balance:{" "}
              <strong className="text-emerald-700 tabular-nums dark:text-emerald-300">
                {walletBalance.toLocaleString("en-IN")} Credits
              </strong>{" "}
              — Credits deduct only on Client Final Submit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CREDIT_PACKS.map((pack) => (
              <Button
                key={pack.id}
                type="button"
                size="sm"
                variant={pack.badge ? "default" : "outline"}
                onClick={() => {
                  const next = addWalletCredits(pack.credits);
                  setWalletBalance(next);
                  toast.success(
                    `Added +${pack.credits.toLocaleString("en-IN")} credits (${pack.name}). Balance: ${next.toLocaleString("en-IN")}`
                  );
                }}
              >
                +{pack.credits.toLocaleString("en-IN")} ({pack.name} • ₹
                {pack.priceInr.toLocaleString("en-IN")})
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Search Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by name or email..."
            className="pl-9"
            aria-label="Search photographers"
          />
        </div>
        {usersFetching && !usersLoading ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Refreshing...
          </span>
        ) : null}
      </div>

      {/* Photographers Table */}
      {usersLoading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : usersError ? (
        <EmptyState
          icon={Users}
          title="Unable to load photographers"
          description={getErrorMessage(
            usersErrorObj,
            "Could not fetch photographer accounts."
          )}
          action={
            <Button variant="outline" onClick={() => void refetchUsers()}>
              Retry
            </Button>
          }
        />
      ) : !users || users.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            debouncedSearch
              ? "No matching photographers"
              : "No photographers found"
          }
          description={
            debouncedSearch
              ? `No accounts matched "${debouncedSearch}". Try a different name or email.`
              : "Add your first photographer account to get started."
          }
          action={
            debouncedSearch ? (
              <Button variant="outline" onClick={() => setSearchInput("")}>
                Clear search
              </Button>
            ) : (
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Photographer
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/45 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3.5">Photographer</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Usage</th>
                  <th className="px-4 py-3.5">Plan Expiry</th>
                  <th className="px-4 py-3.5">Admin Note</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => {
                  const isSelf =
                    currentUserEmail.length > 0 &&
                    user.email.toLowerCase() === currentUserEmail.toLowerCase();
                  const isRowToggling = togglingUserId === user.id;

                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-secondary/25"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">
                              {user.name}
                            </span>
                            {user.role === "SUPERADMIN" ? (
                              <Badge variant="outline" className="text-[10px]">
                                Superadmin
                              </Badge>
                            ) : null}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {user.email}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        {user.active ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="destructive">
                            Pending or Suspended
                          </Badge>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs text-muted-foreground">
                        <div className="space-y-0.5">
                          <p className="text-foreground">
                            {user.albumCount ?? 0} / {user.maxAlbums ?? 0} albums
                          </p>
                          <p>
                            {formatMbValue(user.storageUsedMb)} /{" "}
                            {user.maxStorageMb ?? 0} MB
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs text-foreground">
                        {user.planExpiresAt
                          ? formatDate(user.planExpiresAt)
                          : "No Expiry"}
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-muted-foreground">
                        <p
                          className="max-w-[220px] truncate"
                          title={user.adminNote ?? undefined}
                        >
                          {user.adminNote?.trim() || "—"}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={user.active ? "outline" : "default"}
                            disabled={isSelf || isRowToggling}
                            title={
                              isSelf
                                ? "You cannot suspend your own superadmin account"
                                : user.active
                                  ? "Suspend photographer"
                                  : "Activate photographer"
                            }
                            onClick={() => void handleToggleStatus(user)}
                          >
                            {isRowToggling ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : null}
                            {user.active ? "Suspend" : "Activate"}
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingUser(user)}
                          >
                            <Settings2 className="h-3.5 w-3.5" />
                            Edit Plan
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <AddPhotographerDialog open={addOpen} onOpenChange={setAddOpen} />

      <EditUserPlanDialog
        user={editingUser}
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
      />
    </div>
  );
}
