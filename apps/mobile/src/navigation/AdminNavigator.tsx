import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AdminHomeScreen } from '../screens/admin/AdminHomeScreen';
import { AdminOverviewScreen } from '../screens/AdminOverviewScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { CustomerSettingsScreen } from '../screens/customer/CustomerSettingsScreen';
import { AdminStackParamList } from './types';
import { useAppTheme } from '../stores/themeStore';
import { EcivreSEmblemSvg } from '../components/brand/EcivreSLogo';

const Stack = createNativeStackNavigator<AdminStackParamList>();

export const AdminNavigator = () => {
  const { colors } = useAppTheme('admin');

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
      <Stack.Screen name="AdminHome" component={AdminHomeScreen} options={{ title: 'Governance Console' }} />
      <Stack.Screen name="AdminOverview" component={AdminOverviewScreen} options={{ title: 'Platform Telemetry' }} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'System Alerts' }} />
      <Stack.Screen name="CustomerSettings" component={CustomerSettingsScreen} options={{ title: 'Appearance & Security' }} />
    </Stack.Navigator>
  );
};
