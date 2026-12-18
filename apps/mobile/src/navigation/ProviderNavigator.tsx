import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProviderDashboard } from '../screens/provider/ProviderDashboard';
import { ProviderInstantDispatchScreen } from '../screens/provider/ProviderInstantDispatchScreen';
import { ProviderBookingsScreen } from '../screens/provider/ProviderBookingsScreen';
import { ProviderServicesScreen } from '../screens/provider/ProviderServicesScreen';
import { ProviderServiceFormScreen } from '../screens/provider/ProviderServiceFormScreen';
import { ProviderAvailabilityScreen } from '../screens/provider/ProviderAvailabilityScreen';
import { ProviderEarningsScreen } from '../screens/provider/ProviderEarningsScreen';
import { ProviderPayoutScreen } from '../screens/provider/ProviderPayoutScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { BookingChatScreen } from '../screens/common/BookingChatScreen';
import { ProviderStackParamList } from './types';
import { useAppTheme } from '../stores/themeStore';
import { EcivreSEmblemSvg } from '../components/brand/EcivreSLogo';

const Stack = createNativeStackNavigator<ProviderStackParamList>();

export const ProviderNavigator = () => {
  const { colors } = useAppTheme('provider');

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
      <Stack.Screen name="ProviderDashboard" component={ProviderDashboard} options={{ title: 'Provider Workspace' }} />
      <Stack.Screen name="ProviderInstantDispatch" component={ProviderInstantDispatchScreen} options={{ title: 'Instant Dispatch' }} />
      <Stack.Screen name="ProviderBookings" component={ProviderBookingsScreen} options={{ title: 'Client Bookings' }} />
      <Stack.Screen name="ProviderServices" component={ProviderServicesScreen} options={{ title: 'My Services' }} />
      <Stack.Screen name="ProviderServiceForm" component={ProviderServiceFormScreen} options={{ title: 'Publish / Edit Service' }} />
      <Stack.Screen name="ProviderAvailability" component={ProviderAvailabilityScreen} options={{ title: 'Operating Hours' }} />
      <Stack.Screen name="ProviderEarnings" component={ProviderEarningsScreen} options={{ title: 'Revenue & Earnings' }} />
      <Stack.Screen name="ProviderPayouts" component={ProviderPayoutScreen} options={{ title: 'Payouts' }} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Partner Profile' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <Stack.Screen name="BookingChat" component={BookingChatScreen} options={{ title: 'Client Chat' }} />
    </Stack.Navigator>
  );
};
