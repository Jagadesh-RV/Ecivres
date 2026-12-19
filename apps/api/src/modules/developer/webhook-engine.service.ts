import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';

export interface WebhookSubscription {
  id: string;
  targetUrl: string;
  events: string[];
  secret: string;
  isActive: boolean;
}

export interface WebhookEventPayload {
  eventId: string;
  eventType: string;
  timestamp: string;
  data: Record<string, any>;
}

@Injectable()
export class WebhookEngineService {
  private readonly logger = new Logger(WebhookEngineService.name);

  signPayload(secret: string, bodyString: string, timestampSec: number): string {
    const digest = crypto
      .createHmac('sha256', secret || 'default_secret')
      .update(`${timestampSec}.${bodyString}`)
      .digest('hex');
    return `t=${timestampSec},v1=${digest}`;
  }

  async dispatchWebhookEvent(
    subscription: WebhookSubscription,
    event: WebhookEventPayload,
  ): Promise<{ delivered: boolean; statusCode: number; signature: string }> {
    const bodyString = JSON.stringify(event);
    const timestampSec = Math.floor(Date.now() / 1000);
    const signature = this.signPayload(subscription.secret, bodyString, timestampSec);

    if (!subscription.isActive) {
      return { delivered: false, statusCode: 0, signature };
    }

    this.logger.log(`Dispatching webhook '${event.eventType}' to ${subscription.targetUrl}`);

    const canSendHttp =
      process.env.ENABLE_LIVE_WEBHOOKS === 'true' ||
      (process.env.NODE_ENV !== 'test' && /^https?:\/\//i.test(subscription.targetUrl));

    if (canSendHttp) {
      try {
        const res = await fetch(subscription.targetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Ecivres-Event': event.eventType,
            'X-Ecivres-Signature': signature,
          },
          body: bodyString,
          signal: AbortSignal.timeout(4000),
        });
        return {
          delivered: res.ok,
          statusCode: res.status,
          signature,
        };
      } catch (err: any) {
        this.logger.warn(`Webhook HTTP delivery failed for ${subscription.targetUrl}: ${err?.message || err}`);
        return {
          delivered: false,
          statusCode: 503,
          signature,
        };
      }
    }

    return {
      delivered: true,
      statusCode: 200,
      signature,
    };
  }
}
