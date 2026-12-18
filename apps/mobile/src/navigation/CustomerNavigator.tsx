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
      <Stack.Screen name="CustomerDashboard" component={CustomerDashboard} options={{ title: 'Dashboard' }} />
      <Stack.Screen name="CustomerInstantBooking" component={CustomerInstantBookingScreen} options={{ title: 'Book Instantly' }} />
      <Stack.Screen name="CategoryList" component={CategoryListScreen} options={{ title: 'Categories' }} />
      <Stack.Screen name="ServiceList" component={ServiceListScreen} options={{ title: 'Services' }} />
      <Stack.Screen name="ServiceDetails" component={ServiceDetailsScreen} options={{ title: 'Service Details' }} />
      <Stack.Screen name="ProviderDetails" component={ProviderDetailsScreen} options={{ title: 'Provider Details' }} />
      <Stack.Screen name="CustomerBookings" component={CustomerBookingsScreen} options={{ title: 'My Bookings' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
    </Stack.Navigator>
  );
};
