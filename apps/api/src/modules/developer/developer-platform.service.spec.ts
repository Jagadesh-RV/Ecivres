import { Test, TestingModule } from '@nestjs/testing';
import { DeveloperPlatformService } from './developer-platform.service';
import { WebhookEngineService } from './webhook-engine.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('DeveloperPlatformService', () => {
  let service: DeveloperPlatformService;
  let webhookEngine: WebhookEngineService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeveloperPlatformService,
        WebhookEngineService,
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    service = module.get<DeveloperPlatformService>(DeveloperPlatformService);
    webhookEngine = module.get<WebhookEngineService>(WebhookEngineService);
  });

  it('should generate API key with custom scopes and rate limits', async () => {
    const key = await service.createApiKey('dev_100', 'Production App', ['READ_SERVICES']);
    expect(key.apiKey).toContain('ecv_live_');
    expect(key.scopes).toContain('READ_SERVICES');
    expect(key.rateLimitPerMinute).toBe(600);
  });

  it('should register webhook subscriptions and sign secrets', async () => {
    const sub = await service.registerWebhook('dev_100', 'https://example.com/webhooks', ['booking.created']);
    expect(sub.targetUrl).toBe('https://example.com/webhooks');
    expect(sub.secret).toContain('whsec_');
  });

  it('should generate HMAC-SHA256 webhook signature on event dispatch', async () => {
    const res = await webhookEngine.dispatchWebhookEvent(
      {
        id: 'wh_1',
        targetUrl: 'https://example.com/hook',
        events: ['booking.created'],
        secret: 'whsec_test_123',
        isActive: true,
      },
      {
        eventId: 'evt_1',
        eventType: 'booking.created',
        timestamp: '2026-12-18T12:00:00Z',
        data: { bookingId: 'bk_1' },
      },
    );
    expect(res.delivered).toBe(true);
    expect(res.signature).toMatch(/^t=\d+,v1=[a-f0-9]{64}$/);
  });
});
