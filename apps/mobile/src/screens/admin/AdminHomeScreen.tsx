import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenContainer, Card, Badge, ThemeModeSelector } from '../../components/ui';
import { EcivreSEmblemSvg } from '../../components/brand/EcivreSLogo';
import { HERO_VISUALS } from '../../theme/visuals';
import { typography, spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';
import { useAuthStore } from '../../stores/authStore';
import client from '../../services/api/client';

export const AdminHomeScreen = () => {
  const { colors } = useAppTheme('admin');
  const logout = useAuthStore((state) => state.logout);
  const navigation = useNavigation<any>();
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await client.get('/admin/dashboard-stats');
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load mobile admin stats', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.adminHero}>
          <Image source={HERO_VISUALS.admin} style={styles.adminBackdrop} resizeMode="cover" />
          <View style={styles.adminBackdropScrim} />
          <View style={[styles.header, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <EcivreSEmblemSvg size={36} appIcon />
            <View>
              <Text style={[styles.title, { color: '#F8F7F4' }]}>Governance Console</Text>
              <Text style={[styles.subtitle, { color: '#C7C9C4' }]}>System activity &amp; platform performance</Text>
            </View>
          </View>
        </View>

        <ThemeModeSelector />

        {stats && (
          <View style={styles.grid}>
            <Card variant="outlined" style={styles.card}>
              <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Platform Users</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>{stats.totalUsersCount}</Text>
              <Text style={[styles.cardDesc, { color: colors.textMuted }]}>{stats.totalCustomersCount} Customers / {stats.totalProvidersCount} Providers</Text>
            </Card>

            <Card variant="outlined" style={styles.card}>
              <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Gross Volume</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>${stats.platformGrossVolume?.toFixed(2)}</Text>
              <Text style={[styles.cardDesc, { color: colors.textMuted }]}>Completed booking volume</Text>
            </Card>

            <Card variant="outlined" style={styles.card}>
              <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Pending Verification</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>{stats.pendingProvidersCount}</Text>
              <Badge label="Awaiting Review" variant="warning" />
            </Card>
          </View>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('AdminOverview')}
          >
            <Text style={[styles.navBtnText, { color: colors.text }]}>Platform Telemetry</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Text style={[styles.navBtnText, { color: colors.text }]}>System Alerts</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navBtn, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
            onPress={logout}
          >
            <Text style={[styles.navBtnText, { color: colors.danger }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
  },
  adminHero: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    borderRadius: 20,
    backgroundColor: '#252B2C',
    padding: 18,
    overflow: 'hidden',
  },
  adminBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.28,
  },
  adminBackdropScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(20, 24, 25, 0.55)',
  },
  header: {
    marginBottom: 0,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xxl,
  },
  subtitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    marginTop: 2,
  },
  grid: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  card: {
    padding: spacing.md,
  },
  cardLabel: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
    textTransform: 'uppercase',
  },
  cardValue: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xl,
    marginVertical: spacing.xs,
  },
  cardDesc: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
  },
  actionsRow: {
    gap: spacing.sm,
    paddingBottom: spacing.xl,
  },
  navBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  navBtnText: {
    fontWeight: '700',
    fontSize: 14,
  },
});
