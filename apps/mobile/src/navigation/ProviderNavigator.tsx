import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProviderDashboard } from '../screens/provider/ProviderDashboard';
import { ProviderInstantDispatchScreen } from '../screens/provider/ProviderInstantDispatchScreen';
import { ProviderBookingsScreen } from '../screens/provider/ProviderBookingsScreen';
import { ProviderServicesScreen } from '../screens/provider/ProviderServicesScreen';
import { ProviderServiceFormScreen } from '../screens/provider/ProviderServiceFormScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ProviderStackParamList } from './types';

const Stack = createNativeStackNavigator<ProviderStackParamList>();

export const ProviderNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: '#141416' },
        headerTitleStyle: { fontWeight: '800', color: '#FAF8F4' },
        headerTintColor: '#FF8A6B',
      }}
    >
      <Stack.Screen name="ProviderDashboard" component={ProviderDashboard} options={{ title: 'Provider Dashboard' }} />
      <Stack.Screen name="ProviderInstantDispatch" component={ProviderInstantDispatchScreen} options={{ title: 'Instant Dispatch' }} />
      <Stack.Screen name="ProviderBookings" component={ProviderBookingsScreen} options={{ title: 'Manage Bookings' }} />
      <Stack.Screen name="ProviderServices" component={ProviderServicesScreen} options={{ title: 'Manage Services' }} />
      <Stack.Screen name="ProviderServiceForm" component={ProviderServiceFormScreen} options={{ title: 'Service Details' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
    </Stack.Navigator>
  );
};
