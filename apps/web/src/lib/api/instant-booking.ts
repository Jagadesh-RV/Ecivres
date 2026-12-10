import { client } from "../axios";

export const instantBookingApi = {
  getAddresses: async () => (await client.get("/instant-booking/addresses")).data,
  addAddress: async (payload: {
    label?: string;
    addressLine: string;
    landmark?: string;
    city?: string;
    latitude: number;
    longitude: number;
    isDefault?: boolean;
  }) => (await client.post("/instant-booking/addresses", payload)).data,
  deleteAddress: async (id: string) =>
    (await client.delete(`/instant-booking/addresses/${id}`)).data,

  geocode: async (query: string) =>
    (await client.get("/instant-booking/geocode", { params: { query } })).data,
  reverseGeocode: async (latitude: number, longitude: number) =>
    (await client.get("/instant-booking/reverse-geocode", { params: { latitude, longitude } })).data,

  discoverProviders: async (params: {
    categoryId?: string;
    serviceId?: string;
    latitude: number;
    longitude: number;
    radiusKm?: number;
  }) => (await client.get("/instant-booking/discover", { params })).data,

  createRequest: async (payload: {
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
    paymentMethod?: "CASH" | "ONLINE";
    idempotencyKey?: string;
  }) => (await client.post("/instant-booking/requests", payload)).data,

  listRequests: async () => (await client.get("/instant-booking/requests")).data,
  getRequest: async (id: string) => (await client.get(`/instant-booking/requests/${id}`)).data,
  retryRequest: async (id: string) =>
    (await client.post(`/instant-booking/requests/${id}/retry`)).data,
  cancelRequest: async (id: string, reason?: string, isExcused?: boolean) =>
    (await client.post(`/instant-booking/requests/${id}/cancel`, { reason, isExcused })).data,
  settleRequest: async (id: string, paymentMethod: "CASH" | "ONLINE", transactionId?: string) =>
    (await client.post(`/instant-booking/requests/${id}/settle`, { paymentMethod, transactionId }))
      .data,

  // Provider
  getProviderDashboard: async () =>
    (await client.get("/instant-booking/provider/dashboard")).data,
  updateProviderAvailability: async (payload: Record<string, any>) =>
    (await client.patch("/instant-booking/provider/availability", payload)).data,
  updateProviderLocation: async (payload: {
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    heading?: number;
    speedKmh?: number;
  }) => (await client.post("/instant-booking/provider/location", payload)).data,
  acceptOffer: async (offerId: string) =>
    (await client.post(`/instant-booking/offers/${offerId}/accept`)).data,
  declineOffer: async (offerId: string, reason?: string) =>
    (await client.post(`/instant-booking/offers/${offerId}/decline`, { reason })).data,
  transitionStatus: async (
    requestId: string,
    status: "PROVIDER_EN_ROUTE" | "ARRIVED" | "SERVICE_IN_PROGRESS" | "COMPLETED",
    notes?: string,
  ) => (await client.patch(`/instant-booking/requests/${requestId}/status`, { status, notes })).data,

  // Admin
  getAdminOverview: async () => (await client.get("/instant-booking/admin/overview")).data,
  updateAdminPolicy: async (payload: Record<string, any>) =>
    (await client.patch("/instant-booking/admin/policies", payload)).data,
};
