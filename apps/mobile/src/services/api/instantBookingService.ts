import client from './client';

export type DispatchStrategy = 'CONTROLLED_SIMULTANEOUS' | 'SEQUENTIAL';
export type ProviderOnlineStatus = 'OFFLINE' | 'ONLINE' | 'PAUSED' | 'BUSY';

export interface CoordinatesPayload {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  heading?: number;
  speedKmh?: number;
}

export interface CreateInstantBookingPayload {
  serviceId: string;
  issueDescription: string;
  requirements?: Record<string, any>;
  photoUrls?: string[];
  quantity?: number;
  customerAddress: string;
  landmark?: string;
  instructions?: string;
  latitude: number;
  longitude: number;
  paymentMethod?: 'CASH' | 'ONLINE';
  idempotencyKey?: string;
}

export const instantBookingService = {
  async listSavedAddresses() {
    const res = await client.get('/instant-booking/addresses');
    return res.data;
  },

  async createSavedAddress(payload: {
    label?: string;
    addressLine: string;
    landmark?: string;
    city?: string;
    postalCode?: string;
    latitude: number;
    longitude: number;
    isDefault?: boolean;
  }) {
    const res = await client.post('/instant-booking/addresses', payload);
    return res.data;
  },

  async geocode(query: string) {
    const res = await client.get('/instant-booking/geocode', { params: { query } });
    return res.data;
  },

  async reverseGeocode(latitude: number, longitude: number) {
    const res = await client.get('/instant-booking/reverse-geocode', {
      params: { latitude, longitude },
    });
    return res.data;
  },

  async discoverNearbyProviders(params: {
    latitude: number;
    longitude: number;
    categoryId?: string;
    serviceId?: string;
    radiusKm?: number;
  }) {
    const res = await client.get('/instant-booking/discover', { params });
    return res.data;
  },

  async createInstantBooking(payload: CreateInstantBookingPayload) {
    const res = await client.post('/instant-booking/requests', payload);
    return res.data;
  },

  async listCustomerRequests() {
    const res = await client.get('/instant-booking/requests');
    return res.data;
  },

  async getRequestDetails(requestId: string) {
    const res = await client.get(`/instant-booking/requests/${requestId}`);
    return res.data;
  },

  async retryRequest(requestId: string) {
    const res = await client.post(`/instant-booking/requests/${requestId}/retry`);
    return res.data;
  },

  async cancelRequest(requestId: string, reason?: string, isExcused = false) {
    const res = await client.post(`/instant-booking/requests/${requestId}/cancel`, {
      reason,
      isExcused,
    });
    return res.data;
  },

  async settleRequestPayment(requestId: string, paymentMethod: 'CASH' | 'ONLINE') {
    const res = await client.post(`/instant-booking/requests/${requestId}/settle`, {
      paymentMethod,
    });
    return res.data;
  },

  // Provider endpoints
  async getProviderDashboard() {
    const res = await client.get('/instant-booking/provider/dashboard');
    return res.data;
  },

  async updateProviderAvailability(payload: {
    onlineStatus?: ProviderOnlineStatus;
    available24x7?: boolean;
    maxConcurrentJobs?: number;
    instantBookingEnabled?: boolean;
    serviceRadiusKm?: number;
    weeklySchedule?: any[];
  }) {
    const res = await client.patch('/instant-booking/provider/availability', payload);
    return res.data;
  },

  async updateProviderLocation(payload: CoordinatesPayload) {
    const res = await client.post('/instant-booking/provider/location', payload);
    return res.data;
  },

  async acceptOffer(offerId: string) {
    const res = await client.post(`/instant-booking/offers/${offerId}/accept`);
    return res.data;
  },

  async declineOffer(offerId: string, reason?: string) {
    const res = await client.post(`/instant-booking/offers/${offerId}/decline`, { reason });
    return res.data;
  },

  async updateDispatchStatus(
    requestId: string,
    status: 'PROVIDER_EN_ROUTE' | 'ARRIVED' | 'SERVICE_IN_PROGRESS' | 'COMPLETED',
    notes?: string,
  ) {
    const res = await client.patch(`/instant-booking/requests/${requestId}/status`, {
      status,
      notes,
    });
    return res.data;
  },

  async registerPushToken(token: string, platform: 'ANDROID' | 'IOS' | 'WEB') {
    const res = await client.post('/instant-booking/push/register', { token, platform });
    return res.data;
  },

  async ackOfferPush(offerId: string) {
    const res = await client.post(`/instant-booking/push/ack/${offerId}`, { status: 'DELIVERED' });
    return res.data;
  },

  // Admin endpoints
  async getAdminOverview() {
    const res = await client.get('/instant-booking/admin/overview');
    return res.data;
  },
};
