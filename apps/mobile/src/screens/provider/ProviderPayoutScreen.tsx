import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { ScreenContainer } from '../../components/ui';
import { useAppTheme } from '../../stores/themeStore';
import client from '../../services/api/client';

export const ProviderPayoutScreen = () => {
  const { colors } = useAppTheme('provider');
  const [summary, setSummary] = useState<{
    grossCompletedNet?: number;
    availableBalance: number;
    pendingAmount: number;
    paidOutAmount: number;
    history: any[];
  }>({
    grossCompletedNet: 0,
    availableBalance: 0,
    pendingAmount: 0,
    paidOutAmount: 0,
    history: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPayoutSummary = useCallback(async () => {
    try {
      const res = await client.get('/payouts/summary');
      if (res.data) {
        setSummary({
          grossCompletedNet: res.data.grossCompletedNet ?? 0,
          availableBalance: res.data.availableBalance ?? 0,
          pendingAmount: res.data.pendingAmount ?? 0,
          paidOutAmount: res.data.paidOutAmount ?? 0,
          history: Array.isArray(res.data.history) ? res.data.history : [],
        });
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Unable to load payout ledger');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPayoutSummary();
  }, [fetchPayoutSummary]);

  const handleRequestPayout = async () => {
    const parsedAmount = parseFloat(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 10) {
      Alert.alert('Minimum Amount', 'Minimum withdrawal amount is $10.00.');
      return;
    }
    if (!bankAccountName.trim() || !accountNumber.trim() || !routingNumber.trim()) {
      Alert.alert('Missing Bank Details', 'Please enter bank account name, account number, and routing/IFSC code.');
      return;
    }
    setSubmitting(true);
    try {
      await client.post('/payouts/request', {
        amount: parsedAmount,
        bankAccountName: bankAccountName.trim(),
        accountNumber: accountNumber.trim(),
        routingNumber: routingNumber.trim(),
      });
      Alert.alert('Payout Submitted', 'Your withdrawal request is queued for disbursement.');
      setModalOpen(false);
      setAmount('');
      fetchPayoutSummary();
    } catch (err: any) {
      Alert.alert('Request Failed', err?.response?.data?.message || 'Could not submit payout');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchPayoutSummary();
            }}
          />
        }
      >
        <Text style={[styles.title, { color: colors.text }]}>Provider Payouts &amp; Ledger</Text>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textMuted }]}>Available Balance (After 10% Commission)</Text>
          <Text style={[styles.amount, { color: colors.success }]}>
            ${summary.availableBalance.toFixed(2)}
          </Text>
          <View style={[styles.metricsRow, { borderTopColor: colors.divider }]}>
            <View>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Pending Withdrawals</Text>
              <Text style={[styles.metricVal, { color: colors.warning }]}>${summary.pendingAmount.toFixed(2)}</Text>
            </View>
            <View>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Disbursed Total</Text>
              <Text style={[styles.metricVal, { color: colors.text }]}>${summary.paidOutAmount.toFixed(2)}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: summary.availableBalance >= 10 ? colors.primary : colors.borderStrong },
            ]}
            activeOpacity={0.85}
            disabled={summary.availableBalance < 10}
            onPress={() => {
              setAmount(summary.availableBalance.toFixed(2));
              setModalOpen(true);
            }}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
              {summary.availableBalance >= 10 ? 'Request Bank Withdrawal' : 'Minimum $10.00 Required'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Withdrawal History</Text>
        {summary.history.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              No withdrawal requests yet. Complete and settle bookings to unlock payouts.
            </Text>
          </View>
        ) : (
          summary.history.map((item) => (
            <View
              key={item.id}
              style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.historyTop}>
                <Text style={[styles.historyAmt, { color: colors.text }]}>
                  ${Number(item.amount || 0).toFixed(2)}
                </Text>
                <Text
                  style={[
                    styles.historyStatus,
                    {
                      color: item.status === 'APPROVED' || item.status === 'COMPLETED' ? colors.success : colors.warning,
                      backgroundColor:
                        item.status === 'APPROVED' || item.status === 'COMPLETED' ? colors.successSoft : colors.warningSoft,
                    },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
              <Text style={[styles.historySub, { color: colors.textMuted }]}>
                {item.bankAccountName} (•••• {item.accountLast4}) ·{' '}
                {new Date(item.requestedAt).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Request Bank Payout</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="Amount (USD)"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            />
            <TextInput
              value={bankAccountName}
              onChangeText={setBankAccountName}
              placeholder="Account Holder / Business Name"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            />
            <TextInput
              value={accountNumber}
              onChangeText={setAccountNumber}
              placeholder="Bank Account Number"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            />
            <TextInput
              value={routingNumber}
              onChangeText={setRoutingNumber}
              placeholder="Routing / IFSC Code"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceSecondary }]}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setModalOpen(false)}
                style={[styles.modalBtn, { borderColor: colors.border, borderWidth: 1 }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleRequestPayout}
                disabled={submitting}
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
              >
                <Text style={{ color: colors.onPrimary, fontWeight: '700' }}>
                  {submitting ? 'Submitting...' : 'Confirm'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 14 },
  card: { padding: 18, borderRadius: 18, borderWidth: 1, marginBottom: 18 },
  label: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  amount: { fontSize: 32, fontWeight: '800', marginVertical: 8 },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, marginBottom: 8 },
  metricLabel: { fontSize: 11, fontWeight: '600' },
  metricVal: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  button: { marginTop: 10, paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  buttonText: { fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  emptyBox: { padding: 16, borderRadius: 14, borderWidth: 1 },
  emptyText: { fontSize: 13 },
  historyCard: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  historyAmt: { fontSize: 16, fontWeight: '800' },
  historyStatus: { fontSize: 11, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  historySub: { fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20,24,25,0.65)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  modalBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
});
