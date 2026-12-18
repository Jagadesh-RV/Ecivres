import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { ScreenContainer, Card, Badge } from '../../components/ui';
import { typography, spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';
import client from '../../services/api/client';

export const ProviderEarningsScreen = () => {
  const { colors } = useAppTheme('provider');
  const [summary, setSummary] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEarnings = async () => {
    try {
      const res = await client.get('/payments/provider/earnings');
      setSummary(res.data);
    } catch (err) {
      console.error('Failed to load mobile provider earnings', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEarnings();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchEarnings();
  };

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Revenue &amp; Payouts</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Instant payouts &amp; transaction ledger
          </Text>
        </View>

        {summary && (
          <View style={styles.content}>
            <Card variant="outlined" style={[styles.mainCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Net Earnings (Available Payout)
              </Text>
              <Text style={[styles.netValue, { color: colors.success }]}>
                ${summary.netEarnings?.toFixed(2)}
              </Text>
              <Text style={[styles.desc, { color: colors.textMuted }]}>
                Gross Sales: ${summary.grossRevenue?.toFixed(2)} | Platform Fee (10%): ${summary.totalPlatformFees?.toFixed(2)}
              </Text>
              <TouchableOpacity
                style={[styles.payoutButton, { backgroundColor: colors.primary }]}
                onPress={() => Alert.alert('Payout', 'Payout request sent to Stripe Connected Account!')}
              >
                <Text style={[styles.payoutButtonText, { color: colors.onPrimary }]}>
                  Request Instant Payout
                </Text>
              </TouchableOpacity>
            </Card>

            <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Payments</Text>

            {summary.recentPayments?.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                No payments received yet.
              </Text>
            ) : (
              summary.recentPayments?.map((pay: any) => (
                <Card key={pay.id} variant="outlined" style={[styles.payCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.row}>
                    <Text style={[styles.serviceName, { color: colors.text }]}>
                      {pay.booking?.service?.name || 'Service'}
                    </Text>
                    <Badge label={pay.status} variant="success" />
                  </View>
                  <View style={styles.row}>
                    <Text style={[styles.clientEmail, { color: colors.textMuted }]}>
                      {pay.booking?.customer?.user?.email || 'Client'}
                    </Text>
                    <Text style={[styles.amount, { color: colors.success }]}>
                      +${pay.amount?.toFixed(2)}
                    </Text>
                  </View>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.md },
  header: { marginTop: spacing.md, marginBottom: spacing.lg },
  title: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.xxl },
  subtitle: { fontFamily: typography.fontFamily.medium, fontSize: typography.fontSize.sm, marginTop: 2 },
  content: { gap: spacing.md, paddingBottom: spacing.xl },
  mainCard: { padding: spacing.md },
  label: { fontFamily: typography.fontFamily.semibold, fontSize: typography.fontSize.xs, textTransform: 'uppercase' },
  netValue: { fontFamily: typography.fontFamily.bold, fontSize: 28, marginVertical: spacing.xs },
  desc: { fontFamily: typography.fontFamily.regular, fontSize: typography.fontSize.xs },
  payoutButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: 999,
    alignItems: 'center',
  },
  payoutButtonText: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.sm },
  sectionTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.md, marginTop: spacing.md },
  emptyText: { fontFamily: typography.fontFamily.regular, fontSize: typography.fontSize.sm },
  payCard: { padding: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 2 },
  serviceName: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.sm },
  clientEmail: { fontFamily: typography.fontFamily.regular, fontSize: typography.fontSize.xs },
  amount: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.sm },
});
