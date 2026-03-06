// src/controllers/payment.controller.ts
import { Request, Response } from "express";
import Stripe from "stripe";
import { env } from "../config/env";
import { AuthRequest } from "../utils/types";
import { sendSuccess, sendError } from "../utils/helpers";
import { paymentService } from "../services/payment.service";

export const createSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const result = await paymentService.createSubscription(req.user!.userId);
    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, err.message || "Failed to create subscription", 500);
  }
};

export const createVIP = async (req: AuthRequest, res: Response) => {
  try {
    const result = await paymentService.createVIPPurchase(req.user!.userId);
    return sendSuccess(res, result);
  } catch (err: any) {
    return sendError(res, err.message || "Failed to create VIP purchase", 500);
  }
};

export const createDonation = async (req: AuthRequest, res: Response) => {
  try {
    const { authorId } = req.params;
    const { amount, message } = req.body;

    const donation = await paymentService.createDonation(
      req.user!.userId,
      authorId,
      amount,
      message
    );

    return sendSuccess(res, donation, 201);
  } catch (err: any) {
    return sendError(res, err.message || "Failed to create donation", 500);
  }
};

export const stripeWebhook = async (req: Request, res: Response) => {
  try {
    if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
      return res.status(200).json({ received: true });
    }

    const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2024-10-28.acacia" as any });
    const sig = req.headers["stripe-signature"] as string;
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      env.STRIPE_WEBHOOK_SECRET
    );

    await paymentService.handleWebhook(event);

    return res.status(200).json({ received: true });
  } catch (err: any) {
    console.error("Webhook error:", err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }
};
