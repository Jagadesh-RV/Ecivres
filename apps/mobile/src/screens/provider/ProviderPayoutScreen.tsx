import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { ScreenContainer } from '../../components/ui';
import { useAppTheme } from '../../stores/themeStore';

export const ProviderPayoutScreen = () => {
  const { colors } = useAppTheme('provider');

  return (
    <ScreenContainer style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Stripe Connect Payouts</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.textMuted }]}>Available Balance</Text>
        <Text style={[styles.amount, { color: colors.success }]}>$450.00</Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
          onPress={() => Alert.alert('Stripe Connect', 'Opening connected payout account summary.')}
        >
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Express Dashboard</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 16 },
  card: { padding: 20, borderRadius: 16, borderWidth: 1 },
  label: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 32, fontWeight: '800', marginVertical: 8 },
  button: { marginTop: 12, paddingVertical: 13, borderRadius: 999, alignItems: 'center' },
  buttonText: { fontWeight: '700', fontSize: 14 },
});
