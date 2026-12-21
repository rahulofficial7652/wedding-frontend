import {
  apiRequest,
  clearAuthSession,
  setAuthSession,
} from "@/lib/api-client";
import {
  completeGoogleLoginFromToken,
  consumeGoogleOAuthTokenFromLocation,
  getGoogleLoginUrl,
  startGoogleLogin,
} from "@/lib/google-auth";
import { ApiError, type MessageResponse } from "@/types/api.types";
import type {
  AuthUser,
  LoginRequestDTO,
  LoginResponseDTO,
  SignupRequestDTO,
  SignupResponseDTO,
} from "@/types/auth.types";

export function getPostAuthRoute(role?: string | null): string {
  const normalized = role?.trim().replace(/^ROLE_/, "").toUpperCase();
  return normalized === "SUPERADMIN" ? "/admin" : "/albums";
}

export type SignupAuthResult =
  | { authenticated: true; user: AuthUser; redirectTo: string }
  | { authenticated: false; pendingApproval: boolean; message: string };

export const authService = {
  async login(payload: LoginRequestDTO): Promise<LoginResponseDTO> {
    const response = await apiRequest<LoginResponseDTO>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
    setAuthSession(response.token, {
      email: response.email,
      name: response.name,
      role: response.role,
    });
    return response;
  },

  async signup(payload: SignupRequestDTO): Promise<SignupResponseDTO> {
    return apiRequest<SignupResponseDTO>("/api/v1/auth/signup", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
  },

  async signupAndAuthenticate(
    payload: SignupRequestDTO
  ): Promise<SignupAuthResult> {
    const created = await authService.signup(payload);

    if (created.token) {
      const user: AuthUser = {
        email: created.email,
        name: created.name,
        role: String(created.role),
      };
      setAuthSession(created.token, user);
      return {
        authenticated: true,
        user,
        redirectTo: getPostAuthRoute(user.role),
      };
    }

    try {
      const session = await authService.login({
        email: payload.email,
        password: payload.password,
      });
      const user: AuthUser = {
        email: session.email,
        name: session.name,
        role: String(session.role),
      };
      return {
        authenticated: true,
        user,
        redirectTo: getPostAuthRoute(user.role),
      };
    } catch (error) {
      if (error instanceof ApiError && error.errorCode === "ACCOUNT_INACTIVE") {
        return {
          authenticated: false,
          pendingApproval: true,
          message:
            "Account created! It is pending admin approval before you can sign in.",
        };
      }
      return {
        authenticated: false,
        pendingApproval: false,
        message: "Account created! Please sign in to continue.",
      };
    }
  },

  getPostAuthRoute,
  getGoogleLoginUrl,
  startGoogleLogin,
  completeGoogleLoginFromToken,
  consumeGoogleOAuthTokenFromLocation,

  async logout(): Promise<MessageResponse> {
    try {
      return await apiRequest<MessageResponse>("/api/v1/auth/logout", {
        method: "POST",
      });
    } finally {
      clearAuthSession();
    }
  },
};
