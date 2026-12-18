import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useAuthStore,
  PortalScope,
  isPrivilegedUser,
} from '../../stores/authStore';
import { useAppTheme } from '../../stores/themeStore';
import { Button, TextInput, PasswordInput, ScreenContainer } from '../../components/ui';
import { EcivreSLogo } from '../../components/brand/EcivreSLogo';
import { spacing, typography } from '../../theme';
import client from '../../services/api/client';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const PORTAL_META: Record<
  PortalScope,
  {
    label: string;
    title: string;
    subtitle: string;
    badge: string;
    accent: string;
    roleKey: 'customer' | 'provider' | 'admin';
  }
> = {
  CUSTOMER: {
    label: 'Customer',
    title: 'Customer Sign In',
    subtitle: 'Access Book Instantly, live specialist tracking, and scheduled bookings.',
    badge: 'CUSTOMER · MINERAL TEAL',
    accent: '#527C7A',
    roleKey: 'customer',
  },
  PROVIDER: {
    label: 'Provider',
    title: 'Service Provider Login',
    subtitle: 'Broadcast GPS coordinates, claim urgent dispatch waves, and manage bookings.',
    badge: 'PROVIDER · SAGE & MOSS',
    accent: '#647D63',
    roleKey: 'provider',
  },
  ADMIN: {
    label: 'Admin',
    title: 'Admin Operations Login',
    subtitle: 'Platform governance, partner approval, and dispatch policy telemetry.',
    badge: 'ADMIN · SLATE INDIGO',
    accent: '#606B8C',
    roleKey: 'admin',
  },
};

export const LoginScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialPortal: PortalScope = route?.params?.portal || 'CUSTOMER';
  const [portal, setPortal] = useState<PortalScope>(initialPortal);
  const login = useAuthStore((state) => state.login);
  const [isLoading, setIsLoading] = useState(false);

  const meta = PORTAL_META[portal];
  const { colors } = useAppTheme(meta.roleKey);

  useEffect(() => {
    if (route?.params?.portal) {
      setPortal(route.params.portal);
    }
  }, [route?.params?.portal]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const response = await client.post('/auth/login', data);
      const userData = response.data.user;
      if (portal === 'ADMIN' && !isPrivilegedUser(userData)) {
        Alert.alert('Access Denied', 'This account does not have Administrator permissions.');
        return;
      }
      await login(
        userData,
        response.data.access_token,
        response.data.refresh_token || '',
        portal,
      );
    } catch (error: any) {
      Alert.alert(
        'Login Failed',
        error.response?.data?.message || 'Invalid credentials or API unreachable',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* 3-Portal Switcher matching Web PortalLoginView */}
        <View style={[styles.portalSwitcher, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          {(['CUSTOMER', 'PROVIDER', 'ADMIN'] as PortalScope[]).map((item) => {
            const active = portal === item;
            const itemMeta = PORTAL_META[item];
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setPortal(item)}
                style={[
                  styles.portalTab,
                  active && { backgroundColor: itemMeta.accent },
                ]}
              >
                <Text
                  style={[
                    styles.portalTabText,
                    { color: active ? '#FFFFFF' : colors.textMuted },
                  ]}
                >
                  {itemMeta.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.brandBanner}>
          <EcivreSLogo variant="compact" tone="dark" size={40} subtitle="DISCOVER · CONNECT · TRADE" />
          <Text style={[styles.badgeText, { color: meta.accent }]}>{meta.badge}</Text>
          <Text style={styles.title}>{meta.title}</Text>
          <Text style={styles.subtitle}>{meta.subtitle}</Text>
        </View>

        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                label="Email"
                placeholder="Enter your email"
                keyboardType="email-address"
                autoCapitalize="none"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.email?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordInput
                label="Password"
                placeholder="Enter your password"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value}
                error={errors.password?.message}
              />
            )}
          />

          <TouchableOpacity
            onPress={() => navigation.navigate('ForgotPassword')}
            style={styles.forgotPasswordContainer}
          >
            <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
              Forgot Password?
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Button
            title={`Log In to ${meta.label}`}
            onPress={() => handleSubmit(onSubmit)()}
            isLoading={isLoading}
            style={styles.button}
          />
          <View style={styles.registerContainer}>
            <Text style={[styles.registerText, { color: colors.textMuted }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={[styles.registerLink, { color: colors.primary }]}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
  },
  portalSwitcher: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    padding: 4,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    gap: 4,
  },
  portalTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  portalTabText: {
    fontSize: 12,
    fontWeight: '800',
  },
  brandBanner: {
    marginBottom: spacing.xl,
    backgroundColor: '#252B2C',
    borderRadius: 24,
    padding: 20,
    gap: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginTop: 6,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    color: '#CBD5E1',
    lineHeight: 20,
  },
  form: {
    flex: 1,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: spacing.sm,
  },
  forgotPasswordText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  footer: {
    marginTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  button: {
    marginBottom: spacing.lg,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  registerText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
  },
  registerLink: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.sm,
  },
});
