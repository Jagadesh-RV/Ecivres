import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { useAuthStore, extractUserRoles, isPrivilegedUser } from '../stores/authStore';
import { useAppTheme } from '../stores/themeStore';
import { AuthNavigator } from './AuthNavigator';
import { CustomerNavigator } from './CustomerNavigator';
import { ProviderNavigator } from './ProviderNavigator';
import { AdminNavigator } from './AdminNavigator';
import { ProfileSetupNavigator } from './ProfileSetupNavigator';

export const AppNavigator = () => {
  const {
    isAuthenticated,
    user,
    portalScope,
    isProfileComplete,
    isLoading,
    restoreSession,
  } = useAuthStore();
  const { colors } = useAppTheme();

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const getNavigator = () => {
    if (isLoading) {
      return (
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    if (!isAuthenticated || !user) {
      return <AuthNavigator />;
    }

    if (!isProfileComplete) {
      return <ProfileSetupNavigator />;
    }

    const roles = extractUserRoles(user);
    if (portalScope === 'ADMIN' || (portalScope !== 'CUSTOMER' && portalScope !== 'PROVIDER' && isPrivilegedUser(user))) {
      return <AdminNavigator />;
    }

    if (portalScope === 'PROVIDER' || (portalScope !== 'CUSTOMER' && roles.includes('PROVIDER'))) {
      return <ProviderNavigator />;
    }

    return <CustomerNavigator />;
  };

  return <NavigationContainer>{getNavigator()}</NavigationContainer>;
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
