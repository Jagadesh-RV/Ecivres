import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { ScreenContainer } from '../components/ui';
import { useAppTheme } from '../stores/themeStore';
import client from '../services/api/client';

export const AdminOverviewScreen = () => {
  const { colors } = useAppTheme('admin');
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async () => {
    try {
      const res = await client.get('/admin/dashboard-stats');
      setStats(res.data);
    } catch {
      // keep existing or placeholder telemetry when offline
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <ScreenContainer>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadStats();
            }}
          />
        }
      >
        <Text style={[styles.title, { color: colors.text }]}>Admin Platform Telemetry</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Real-time platform metrics &amp; marketplace governance
        </Text>

        <View style={styles.grid}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardVal, { color: colors.primary }]}>
              {stats?.totalUsersCount ?? '—'}
            </Text>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Total Users</Text>
          </View>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardVal, { color: colors.primary }]}>
              {stats?.totalProvidersCount ?? '—'}
            </Text>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Providers</Text>
          </View>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardVal, { color: colors.success }]}>
              ${stats?.platformGrossVolume !== undefined ? Number(stats.platformGrossVolume).toFixed(0) : '0'}
            </Text>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Gross Volume</Text>
          </View>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardVal, { color: colors.warning }]}>
              {stats?.pendingProvidersCount ?? '0'}
            </Text>
            <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Pending Approvals</Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 12, marginBottom: 16, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47%', padding: 16, borderRadius: 16, borderWidth: 1 },
  cardVal: { fontSize: 22, fontWeight: '800' },
  cardLabel: { fontSize: 12, marginTop: 4 },
});
