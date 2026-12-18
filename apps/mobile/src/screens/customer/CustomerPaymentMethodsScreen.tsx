import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { client } from '../../lib/axios';
import { useAppTheme } from '../../stores/themeStore';

export const CustomerPaymentMethodsScreen: React.FC = () => {
  const { colors } = useAppTheme('customer');
  const [methods, setMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const res = await client.get('/payments/methods/all');
      setMethods(res.data || []);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to fetch payment methods');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMethods();
  }, []);

  const handleSetDefault = async (id: string) => {
    try {
      await client.patch(`/payments/methods/${id}/default`);
      fetchMethods();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update default card');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Card', 'Are you sure you want to remove this saved payment method?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await client.delete(`/payments/methods/${id}`);
            fetchMethods();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to remove card');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Payment Methods</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Saved payment sources & post-service settlement preferences
        </Text>
      </View>

      <FlatList
        data={methods}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              No saved payment methods found.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
              item.isDefault && { borderColor: colors.primary, borderWidth: 2 },
            ]}
          >
            <View style={styles.cardTopRow}>
              <Text style={[styles.brandText, { color: colors.text }]}>{item.brand}</Text>
              {item.isDefault ? (
                <View style={[styles.defaultBadge, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.defaultBadgeText, { color: colors.primary }]}>DEFAULT</Text>
                </View>
              ) : (
                <TouchableOpacity onPress={() => handleSetDefault(item.id)}>
                  <Text style={[styles.setDefaultText, { color: colors.primary }]}>Set Default</Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={[styles.cardNumber, { color: colors.text }]}>
              •••• •••• •••• {item.last4}
            </Text>

            <View style={styles.cardBottomRow}>
              <Text style={[styles.cardholder, { color: colors.textSecondary }]}>
                {item.cardholderName}
              </Text>
              <Text style={[styles.expDate, { color: colors.textMuted }]}>
                Exp {String(item.expMonth).padStart(2, '0')}/{item.expYear}
              </Text>
            </View>

            <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteButton}>
              <Text style={[styles.deleteText, { color: colors.danger }]}>Remove Card</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { padding: 16, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 4 },
  listContent: { padding: 16 },
  emptyContainer: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  card: { borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1 },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandText: { fontSize: 14, fontWeight: '700' },
  defaultBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  defaultBadgeText: { fontSize: 10, fontWeight: '800' },
  setDefaultText: { fontSize: 12, fontWeight: '700' },
  cardNumber: {
    fontSize: 18,
    fontFamily: 'monospace',
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardholder: { fontSize: 12 },
  expDate: { fontSize: 12 },
  deleteButton: { alignSelf: 'flex-end' },
  deleteText: { fontSize: 12, fontWeight: '700' },
});
