"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api-client";
import { adminService } from "@/services/admin.service";
import type {
  AdminUserDTO,
  CreateAdminUserRequestDTO,
  UpdateUserPlanRequestDTO,
} from "@/types/admin.types";

export const adminKeys = {
  all: ["admin"] as const,
  stats: () => [...adminKeys.all, "stats"] as const,
  usersRoot: () => [...adminKeys.all, "users"] as const,
  users: (search: string) => [...adminKeys.usersRoot(), { search }] as const,
};

const LOCAL_ADMIN_USERS_KEY = "lumiere_local_admin_users";

const SEED_ADMIN_USERS: AdminUserDTO[] = [
  {
    id: "admin-demo-1",
    name: "Studio Admin",
    email: "admin@studio.com",
    role: "USER",
    active: true,
    albumCount: 4,
    maxAlbums: 50,
    storageUsedMb: 420,
    maxStorageMb: 10240,
    planExpiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    adminNote: "Season Pack • 1,200 Credits",
    createdAt: new Date().toISOString(),
  },
  {
    id: "admin-demo-2",
    name: "Aarav Photography",
    email: "aarav@weddings.in",
    role: "USER",
    active: true,
    albumCount: 12,
    maxAlbums: 100,
    storageUsedMb: 1850,
    maxStorageMb: 25600,
    planExpiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    adminNote: "Pro Studio Pack • 5,000 Credits",
    createdAt: new Date().toISOString(),
  },
];

export function readLocalAdminUsers(): AdminUserDTO[] {
  if (typeof window === "undefined") return SEED_ADMIN_USERS;
  try {
    const raw = window.localStorage.getItem(LOCAL_ADMIN_USERS_KEY);
    if (!raw) {
      window.localStorage.setItem(
        LOCAL_ADMIN_USERS_KEY,
        JSON.stringify(SEED_ADMIN_USERS)
      );
      return SEED_ADMIN_USERS;
    }
    return JSON.parse(raw) as AdminUserDTO[];
  } catch {
    return SEED_ADMIN_USERS;
  }
}

export function writeLocalAdminUsers(users: AdminUserDTO[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_ADMIN_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function registerLocalAdminAccount(name: string, email: string): AdminUserDTO {
  const existing = readLocalAdminUsers();
  const match = existing.find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
  if (match) return match;
  const created: AdminUserDTO = {
    id: `admin-${Date.now()}`,
    name,
    email,
    role: "USER",
    active: true,
    albumCount: 0,
    maxAlbums: 25,
    storageUsedMb: 0,
    maxStorageMb: 5120,
    planExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    adminNote: "Starter Pack • 300 Credits",
    createdAt: new Date().toISOString(),
  };
  writeLocalAdminUsers([created, ...existing]);
  return created;
}

export function useAdminStats(enabled = true) {
  return useQuery({
    queryKey: adminKeys.stats(),
    // TEMPORARY: Server call commented out to compute stats locally for offline Super Admin control.
    // queryFn: () => adminService.getStats(),
    queryFn: async () => {
      const users = readLocalAdminUsers();
      return {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.active).length,
        totalAlbums: users.reduce((sum, u) => sum + (u.albumCount ?? 0), 0),
        totalStorageMb: users.reduce(
          (sum, u) => sum + (u.storageUsedMb ?? 0),
          0
        ),
      };
    },
    enabled,
  });
}

export function useAdminUsers(search: string, enabled = true) {
  return useQuery({
    queryKey: adminKeys.users(search),
    // TEMPORARY: Server call commented out to manage local studio admin accounts offline.
    // queryFn: () => adminService.getUsers(search),
    queryFn: async () => {
      const term = search.trim().toLowerCase();
      const users = readLocalAdminUsers();
      if (!term) return users;
      return users.filter(
        (u) =>
          u.name.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term)
      );
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to create studio admin accounts locally.
    // mutationFn: (payload: CreateAdminUserRequestDTO) =>
    //   adminService.createUser(payload),
    mutationFn: async (
      payload: CreateAdminUserRequestDTO
    ): Promise<AdminUserDTO> => {
      const created: AdminUserDTO = {
        id: `admin-${Date.now()}`,
        name: payload.name,
        email: payload.email,
        role: "USER",
        active: true,
        albumCount: 0,
        maxAlbums: payload.maxAlbums,
        storageUsedMb: 0,
        maxStorageMb: payload.maxStorageMb,
        planExpiresAt: payload.planExpiresAt,
        adminNote: payload.adminNote,
        createdAt: new Date().toISOString(),
      };
      writeLocalAdminUsers([created, ...readLocalAdminUsers()]);
      return created;
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersRoot() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      toast.success(`Photographer "${created.name}" created`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to create photographer"));
    },
  });
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to toggle account status locally.
    // mutationFn: ({ userId, active }: { userId: string; active: boolean }) =>
    //   adminService.updateUserStatus(userId, { active }),
    mutationFn: async ({
      userId,
      active,
    }: {
      userId: string;
      active: boolean;
    }): Promise<AdminUserDTO> => {
      let updatedUser: AdminUserDTO | null = null;
      const next = readLocalAdminUsers().map((u) => {
        if (u.id !== userId) return u;
        updatedUser = { ...u, active };
        return updatedUser;
      });
      writeLocalAdminUsers(next);
      if (!updatedUser) throw new Error("Account not found");
      return updatedUser;
    },
    onSuccess: (updated) => {
      queryClient.setQueriesData<AdminUserDTO[]>(
        { queryKey: adminKeys.usersRoot() },
        (old) =>
          old
            ? old.map((user) => (user.id === updated.id ? updated : user))
            : old
      );
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersRoot() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      toast.success(
        updated.active
          ? `${updated.name} activated`
          : `${updated.name} suspended`
      );
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update account status"));
    },
  });
}

export function useUpdateUserPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    // TEMPORARY: Server call commented out to update plan limits locally.
    // mutationFn: ({
    //   userId,
    //   payload,
    // }: {
    //   userId: string;
    //   payload: UpdateUserPlanRequestDTO;
    // }) => adminService.updateUserPlan(userId, payload),
    mutationFn: async ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserPlanRequestDTO;
    }): Promise<AdminUserDTO> => {
      let updatedUser: AdminUserDTO | null = null;
      const next = readLocalAdminUsers().map((u) => {
        if (u.id !== userId) return u;
        updatedUser = {
          ...u,
          maxAlbums: payload.maxAlbums,
          maxStorageMb: payload.maxStorageMb,
          planExpiresAt: payload.planExpiresAt,
          adminNote: payload.adminNote,
        };
        return updatedUser;
      });
      writeLocalAdminUsers(next);
      if (!updatedUser) throw new Error("Account not found");
      return updatedUser;
    },
    onSuccess: (updated) => {
      queryClient.setQueriesData<AdminUserDTO[]>(
        { queryKey: adminKeys.usersRoot() },
        (old) =>
          old
            ? old.map((user) => (user.id === updated.id ? updated : user))
            : old
      );
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersRoot() });
      toast.success(`Updated plan for ${updated.name}`);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update user plan"));
    },
  });
}
