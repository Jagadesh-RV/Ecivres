import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CustomerDashboard } from '../screens/customer/CustomerDashboard';
import { CustomerInstantBookingScreen } from '../screens/customer/CustomerInstantBookingScreen';
import { CategoryListScreen } from '../screens/customer/CategoryListScreen';
import { ServiceListScreen } from '../screens/customer/ServiceListScreen';
import { ServiceDetailsScreen } from '../screens/customer/ServiceDetailsScreen';
import { ProviderDetailsScreen } from '../screens/customer/ProviderDetailsScreen';
import { CustomerBookingsScreen } from '../screens/customer/CustomerBookingsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { CustomerFavoritesScreen } from '../screens/customer/CustomerFavoritesScreen';
import { CustomerAddressesScreen } from '../screens/customer/CustomerAddressesScreen';
import { CustomerPaymentMethodsScreen } from '../screens/customer/CustomerPaymentMethodsScreen';
import { CustomerCouponsScreen } from '../screens/customer/CustomerCouponsScreen';
import { CustomerSettingsScreen } from '../screens/customer/CustomerSettingsScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { ReferralInviteScreen } from '../screens/growth/ReferralInviteScreen';
import { BookingChatScreen } from '../screens/common/BookingChatScreen';
import { CustomerStackParamList } from './types';
import { useAppTheme } from '../stores/themeStore';
import { EcivreSEmblemSvg } from '../components/brand/EcivreSLogo';

const Stack = createNativeStackNavigator<CustomerStackParamList>();

export const CustomerNavigator = () => {
  const { colors } = useAppTheme('customer');

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: '800', color: colors.text },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
        headerRight: () => <EcivreSEmblemSvg size={28} appIcon />,
      }}
    >
      <Stack.Screen name="CustomerDashboard" component={CustomerDashboard} options={{ title: 'Customer Workspace' }} />
      <Stack.Screen name="CustomerInstantBooking" component={CustomerInstantBookingScreen} options={{ title: 'Book Instantly' }} />
      <Stack.Screen name="CategoryList" component={CategoryListScreen} options={{ title: 'Categories' }} />
      <Stack.Screen name="ServiceList" component={ServiceListScreen} options={{ title: 'Schedule a Service' }} />
      <Stack.Screen name="ServiceDetails" component={ServiceDetailsScreen} options={{ title: 'Service Details' }} />
      <Stack.Screen name="ProviderDetails" component={ProviderDetailsScreen} options={{ title: 'Provider Profile' }} />
      <Stack.Screen name="CustomerBookings" component={CustomerBookingsScreen} options={{ title: 'My Bookings' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name="CustomerFavorites" component={CustomerFavoritesScreen} options={{ title: 'Saved Favorites' }} />
      <Stack.Screen name="CustomerAddresses" component={CustomerAddressesScreen} options={{ title: 'Saved Addresses' }} />
      <Stack.Screen name="CustomerPaymentMethods" component={CustomerPaymentMethodsScreen} options={{ title: 'Payment Methods' }} />
      <Stack.Screen name="CustomerCoupons" component={CustomerCouponsScreen} options={{ title: 'Active Coupons' }} />
      <Stack.Screen name="CustomerSettings" component={CustomerSettingsScreen} options={{ title: 'Account Settings' }} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="ReferralInvite" component={ReferralInviteScreen} options={{ title: 'Invite & Earn' }} />
      <Stack.Screen name="BookingChat" component={BookingChatScreen} options={{ title: 'Booking Messages' }} />
    </Stack.Navigator>
  );
};
