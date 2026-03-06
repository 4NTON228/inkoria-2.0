// src/middleware/role.middleware.ts
import { Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { AuthRequest } from "../utils/types";

export const requireRole = (...roles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: "Unauthorized" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: "Insufficient permissions" });
    }
    next();
  };
};
