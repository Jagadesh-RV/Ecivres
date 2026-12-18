import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';
import { EcivreSLogo } from '../../components/brand/EcivreSLogo';

export const SplashScreen = () => {
  const { colors, brand } = useAppTheme('brand');
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <EcivreSLogo variant="full" size={88} subtitle="DISCOVER · CONNECT · TRADE" />
      <ActivityIndicator size="large" color={brand.antiqueBrass} style={styles.loader} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    marginTop: spacing.xl,
  },
});
