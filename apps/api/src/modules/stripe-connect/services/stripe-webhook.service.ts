import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import Stripe from 'stripe';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class StripeWebhookService {
  private readonly logger = new Logger(StripeWebhookService.name);

  constructor(private readonly prisma: PrismaService) {}

  verifyAndConstructEvent(
    rawPayload: any,
    signatureHeader?: string,
  ): { type: string; data: { object: any } } {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (webhookSecret && signatureHeader && Buffer.isBuffer(rawPayload)) {
      try {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_key', {
          apiVersion: '2025-01-27' as any,
        });
        return stripe.webhooks.constructEvent(rawPayload, signatureHeader, webhookSecret) as any;
      } catch (err: any) {
        throw new BadRequestException(`Invalid Stripe webhook signature: ${err?.message || err}`);
      }
    }
    return rawPayload;
  }

  async handlePayoutWebhook(
    event: {
      type: string;
      data: { object: { id: string; account?: string; amount?: number; status?: string } };
    },
    signatureHeader?: string,
  ) {
    const verifiedEvent = this.verifyAndConstructEvent(event, signatureHeader);
    this.logger.log(`Processing Stripe Webhook event: ${verifiedEvent.type}`);

    if (verifiedEvent.type === 'payout.paid' || verifiedEvent.type === 'account.updated') {
      const accountId = verifiedEvent.data?.object?.account;
      if (accountId) {
        await this.prisma.stripeConnectAccount.updateMany({
          where: { stripeAccountId: accountId },
          data: { payoutsEnabled: true, detailsSubmitted: true },
        });
      }
    } else if (verifiedEvent.type === 'payment_intent.succeeded') {
      const intentId = verifiedEvent.data?.object?.id;
      const amount = Number(verifiedEvent.data?.object?.amount || 0) / 100;
      if (intentId) {
        await this.handlePaymentSuccess(intentId, amount);
      }
    } else if (verifiedEvent.type === 'payment_intent.payment_failed') {
      const intentId = verifiedEvent.data?.object?.id;
      if (intentId) {
        await this.handlePaymentFailure(intentId, 'Stripe payment_intent.payment_failed');
      }
    }

    return { received: true, eventType: verifiedEvent.type };
  }

  async handlePaymentSuccess(paymentIntentId: string, amount: number) {
    this.logger.log(`Processing payment intent success webhook for ${paymentIntentId} ($${amount})`);
    if ((this.prisma as any).payment?.updateMany) {
      await this.prisma.payment.updateMany({
        where: { transactionId: paymentIntentId },
        data: { status: 'SUCCESS' },
      });
    }
    return { paymentIntentId, status: 'SUCCEEDED', processedAt: new Date().toISOString() };
  }

  async handlePaymentFailure(paymentIntentId: string, errorMessage: string) {
    this.logger.warn(`Processing payment intent failure webhook for ${paymentIntentId}: ${errorMessage}`);
    if ((this.prisma as any).payment?.updateMany) {
      await this.prisma.payment.updateMany({
        where: { transactionId: paymentIntentId },
        data: { status: 'FAILED' },
      });
    }
    return { paymentIntentId, status: 'FAILED', reason: errorMessage };
  }
}
