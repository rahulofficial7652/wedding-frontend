export type UserRole = "ADMIN" | "PHOTOGRAPHER" | "SUPERADMIN";

export interface LoginRequestDTO {
  email: string;
  password: string;
}

export interface LoginResponseDTO {
  email: string;
  name: string;
  role: UserRole | string;
  token: string;
}

export interface SignupRequestDTO {
  name: string;
  email: string;
  password: string;
}

export interface SignupResponseDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole | string;
  token?: string;
}

export interface AuthUser {
  email: string;
  name: string;
  role: string;
}
