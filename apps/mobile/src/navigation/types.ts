export type CustomerStackParamList = {
  CustomerDashboard: undefined;
  CustomerInstantBooking: undefined;
  CategoryList: undefined;
  ServiceList: { categoryId?: string };
  ServiceDetails: { serviceId: string };
  ProviderDetails: { providerId: string };
  CustomerBookings: undefined;
  Notifications: undefined;
  CustomerFavorites: undefined;
  CustomerAddresses: undefined;
  CustomerPaymentMethods: undefined;
  CustomerCoupons: undefined;
  CustomerSettings: undefined;
  EditProfile: undefined;
  ReferralInvite: undefined;
};

export type ProviderStackParamList = {
  ProviderDashboard: undefined;
  ProviderInstantDispatch: undefined;
  ProviderProfileSetup: undefined;
  ProviderBookings: undefined;
  ProviderServices: undefined;
  ProviderServiceForm: { serviceId?: string };
  ProviderAvailability: undefined;
  ProviderEarnings: undefined;
  ProviderPayouts: undefined;
  EditProfile: undefined;
  Notifications: undefined;
};

export type AdminStackParamList = {
  AdminHome: undefined;
  AdminOverview: undefined;
  Notifications: undefined;
  CustomerSettings: undefined;
};
