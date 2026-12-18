import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Button, ScreenContainer } from '../../components/ui';
import { EcivreSLogo } from '../../components/brand/EcivreSLogo';
import { useAppTheme } from '../../stores/themeStore';
import { typography, spacing } from '../../theme';

export const WelcomeScreen = () => {
  const navigation = useNavigation<any>();
  const { colors } = useAppTheme('brand');

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <EcivreSLogo variant="full" size={96} subtitle="DISCOVER · CONNECT · TRADE" />
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Services. Opportunities. Everything in one place.
        </Text>
      </View>
      
      <View style={styles.footer}>
        <Button 
          title="Log In" 
          onPress={() => navigation.navigate('Login')}
          style={styles.button}
        />
        <Button 
          title="Create an Account" 
          variant="outline" 
          onPress={() => navigation.navigate('Register')}
          style={styles.button}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  footer: {
    paddingBottom: spacing.xl,
  },
  button: {
    marginBottom: spacing.md,
  },
});
