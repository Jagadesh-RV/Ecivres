import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AdminHomeScreen } from '../screens/admin/AdminHomeScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { useAppTheme } from '../stores/themeStore';

const Tab = createBottomTabNavigator();

export const AdminTabNavigator = () => {
  const { colors } = useAppTheme('admin');

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
        },
      }}
    >
      <Tab.Screen
        name="AdminHome"
        component={AdminHomeScreen}
        options={{ tabBarLabel: 'Governance' }}
      />
      <Tab.Screen
        name="AdminProfile"
        component={EditProfileScreen}
        options={{ tabBarLabel: 'Account' }}
      />
    </Tab.Navigator>
  );
};
