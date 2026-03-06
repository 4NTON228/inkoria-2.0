// src/routes/payment.routes.ts
import { Router } from "express";
import * as payment from "../controllers/payment.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { donateSchema } from "../validators";

const router = Router();

router.post("/subscribe", authMiddleware, payment.createSubscription);
router.post("/vip", authMiddleware, payment.createVIP);
router.post("/donate/:authorId", authMiddleware, validate(donateSchema), payment.createDonation);

export default router;
