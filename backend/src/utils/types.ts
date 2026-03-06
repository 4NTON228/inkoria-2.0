// src/utils/types.ts
import { Request } from "express";
import { Role } from "@prisma/client";
import { Socket } from "socket.io";

export interface JwtPayload {
  userId: string;
  role: Role;
}

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: Role;
  };
}

export interface AuthSocket extends Socket {
  userId?: string;
  role?: Role;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
  sort?: string;
  order?: "asc" | "desc";
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
