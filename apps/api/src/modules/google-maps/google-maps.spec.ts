import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { GoogleMapsService } from './services/google-maps.service';

describe('GoogleMapsService', () => {
  let service: GoogleMapsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GoogleMapsService],
    }).compile();

    service = module.get<GoogleMapsService>(GoogleMapsService);
  });

  it('should recalculate ETA with traffic condition', async () => {
    const res = await service.recalculateEta('bk_100', 37.77, -122.41);
    expect(res.bookingId).toBe('bk_100');
    expect(res.updatedEtaMinutes).toBe(12);
  });

  it('should geocode address to coordinates', async () => {
    const res = await service.geocodeAddress('123 Main St');
    expect(res.latitude).toBe(37.7749);
    expect(res.longitude).toBe(-122.4194);
  });

  it('should compute fallback route coordinates and distance when offline', async () => {
    const route = await service.calculateRoute(12.9716, 77.5946, 12.9352, 77.6245);
    expect(route.distanceKm).toBeGreaterThan(0);
    expect(route.durationMinutes).toBeGreaterThan(0);
    expect(route.routeCoords).toHaveLength(2);
    expect(route.provider).toBe('HAVERSINE');
  });
});
