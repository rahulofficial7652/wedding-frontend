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

export function useAdminStats(enabled = true) {
  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => adminService.getStats(),
    enabled,
  });
}

export function useAdminUsers(search: string, enabled = true) {
  return useQuery({
    queryKey: adminKeys.users(search),
    queryFn: () => adminService.getUsers(search),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAdminUserRequestDTO) =>
      adminService.createUser(payload),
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
    mutationFn: ({ userId, active }: { userId: string; active: boolean }) =>
      adminService.updateUserStatus(userId, { active }),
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
    mutationFn: ({
      userId,
      payload,
    }: {
      userId: string;
      payload: UpdateUserPlanRequestDTO;
    }) => adminService.updateUserPlan(userId, payload),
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
