// src/services/payment.service.ts
import Stripe from "stripe";
import { prisma } from "../config/db";
import { env } from "../config/env";
import { addXP, XP_REWARDS } from "./xp.service";
import { notificationService } from "./notification.service";

const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: "2024-10-28.acacia" as any })
  : null;

class PaymentService {
  /**
   * Создать подписку (без рекламы)
   */
  async createSubscription(userId: string) {
    if (!stripe) throw new Error("Stripe not configured");

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    // Stripe Customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: env.STRIPE_SUBSCRIPTION_PRICE_ID!,
          quantity: 1,
        },
      ],
      success_url: `${env.APP_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.APP_URL}/subscription/cancel`,
      metadata: { userId },
    });

    await prisma.transaction.create({
      data: {
        userId,
        amount: 4.99,
        type: "SUBSCRIPTION",
        status: "pending",
        metadata: { sessionId: session.id },
      },
    });

    return { checkoutUrl: session.url };
  }

  /**
   * Создать VIP-покупку
   */
  async createVIPPurchase(userId: string) {
    if (!stripe) throw new Error("Stripe not configured");

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: { name: "Inkoria VIP Status" },
            unit_amount: 999, // $9.99
          },
          quantity: 1,
        },
      ],
      success_url: `${env.APP_URL}/vip/success`,
      cancel_url: `${env.APP_URL}/vip/cancel`,
      metadata: { userId, type: "VIP" },
    });

    await prisma.transaction.create({
      data: {
        userId,
        amount: 9.99,
        type: "VIP",
        status: "pending",
        metadata: { sessionId: session.id },
      },
    });

    return { checkoutUrl: session.url };
  }

  /**
   * Обработка Stripe Webhook
   */
  async handleWebhook(event: Stripe.Event) {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const type = session.metadata?.type;

        if (!userId) break;

        if (type === "VIP") {
          await prisma.user.update({
            where: { id: userId },
            data: { isVIP: true },
          });
          await addXP(userId, 500, "VIP_PURCHASE");
          await notificationService.send(userId, "VIP", "Вы получили VIP статус! 👑");
        } else {
          // Подписка
          await prisma.user.update({
            where: { id: userId },
            data: {
              isSubscribed: true,
              subscriptionEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          });
          await addXP(userId, XP_REWARDS.SUBSCRIPTION, "SUBSCRIPTION");
          await notificationService.send(userId, "SUBSCRIPTION", "Подписка активирована! 🎉");
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customer = await stripe!.customers.retrieve(subscription.customer as string);
        if ("email" in customer && customer.email) {
          await prisma.user.updateMany({
            where: { email: customer.email },
            data: { isSubscribed: false, subscriptionEnd: null },
          });
        }
        break;
      }
    }
  }

  /**
   * Донат автору
   */
  async createDonation(userId: string, authorId: string, amount: number, message?: string) {
    const author = await prisma.user.findFirst({
      where: { id: authorId, role: "AUTHOR" },
    });
    if (!author) throw new Error("Author not found");

    const donation = await prisma.donation.create({
      data: { userId, authorId, amount, message },
    });

    await prisma.transaction.create({
      data: { userId, amount, type: "DONATION", status: "completed", metadata: { authorId, donationId: donation.id } },
    });

    // Обновляем баланс автора
    await prisma.user.update({
      where: { id: authorId },
      data: { totalEarned: { increment: amount } },
    });

    // XP донатеру
    await addXP(userId, XP_REWARDS.DONATION_GIVEN, "DONATION");

    // Уведомление автору
    const donor = await prisma.user.findUnique({ where: { id: userId } });
    await notificationService.send(
      authorId,
      "DONATION",
      `${donor?.displayName || donor?.username} отправил вам $${amount}${message ? `: "${message}"` : ""}!`,
      { donationId: donation.id, amount }
    );

    return donation;
  }
}

export const paymentService = new PaymentService();
