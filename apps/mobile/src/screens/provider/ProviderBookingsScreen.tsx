import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert, Modal, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenContainer, Card, Badge, Button } from '../../components/ui';
import { typography, spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';
import client from '../../services/api/client';

export const ProviderBookingsScreen = () => {
  const navigation = useNavigation<any>();
  const { colors } = useAppTheme('provider');
  const [bookings, setBookings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [verifyingBooking, setVerifyingBooking] = useState<any>(null);
  const [pinCode, setPinCode] = useState('');

  const fetchBookings = async () => {
    try {
      const res = await client.get('/bookings/provider');
      setBookings(res.data || []);
    } catch (err) {
      console.error('Failed to load mobile provider bookings', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchBookings();
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await client.patch(`/bookings/${id}/status`, { status });
      fetchBookings();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleVerifyPin = async () => {
    if (!verifyingBooking) return;
    if (!/^\d{4}$/.test(pinCode.trim())) {
      Alert.alert('Invalid PIN', 'Enter the 4-digit arrival PIN provided by the customer.');
      return;
    }
    try {
      await client.post(`/bookings/${verifyingBooking.id}/verify-pin`, { pin: pinCode.trim() });
      Alert.alert('Arrival Verified', 'Booking has started cleanly (IN_PROGRESS).');
      setVerifyingBooking(null);
      setPinCode('');
      fetchBookings();
    } catch (err: any) {
      Alert.alert('Verification Failed', err.response?.data?.message || 'Incorrect PIN');
    }
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Client Bookings</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Manage incoming service appointments &amp; arrival PINs
        </Text>
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card variant="outlined" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.serviceName, { color: colors.text }]}>
                {item.service?.name || 'Service'}
              </Text>
              <Badge
                label={item.status}
                variant={
                  item.status === 'CONFIRMED' || item.status === 'COMPLETED'
                    ? 'success'
                    : item.status === 'CANCELLED'
                      ? 'danger'
                      : 'warning'
                }
              />
            </View>

            <Text style={[styles.customerText, { color: colors.textSecondary }]}>
              Client: {item.customer?.email || item.customer?.user?.email || 'Customer'}
            </Text>
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              {new Date(item.scheduledAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            {item.problemDescription ? (
              <Text style={[styles.detailText, { color: colors.textSecondary }]}>
                Issue: {item.problemDescription}
              </Text>
            ) : null}
            {item.serviceAddress ? (
              <Text style={[styles.detailText, { color: colors.textMuted }]}>
                Location: {item.serviceAddress}
              </Text>
            ) : null}

            {item.status === 'PENDING' && (
              <View style={styles.actionsRow}>
                <Button
                  title="Confirm"
                  size="sm"
                  onPress={() => handleUpdateStatus(item.id, 'CONFIRMED')}
                  style={styles.actionBtn}
                />
                <Button
                  title="Reject"
                  size="sm"
                  variant="outline"
                  onPress={() => handleUpdateStatus(item.id, 'CANCELLED')}
                />
              </View>
            )}

            {(item.status === 'CONFIRMED' || item.status === 'IN_PROGRESS') && (
              <View style={styles.actionsRow}>
                {item.status === 'CONFIRMED' && !item.pinVerified && (
                  <Button
                    title="Verify PIN"
                    size="sm"
                    variant="outline"
                    onPress={() => {
                      setVerifyingBooking(item);
                      setPinCode('');
                    }}
                    style={styles.actionBtn}
                  />
                )}
                <Button
                  title="Mark Completed"
                  size="sm"
                  onPress={() => handleUpdateStatus(item.id, 'COMPLETED')}
                />
                <Button
                  title="Chat"
                  size="sm"
                  variant="outline"
                  onPress={() =>
                    navigation.navigate('BookingChat', {
                      bookingId: item.id,
                      recipientId: item.customerId,
                      recipientLabel: item.customer?.email || 'Customer',
                      role: 'provider',
                    })
                  }
                />
              </View>
            )}
          </Card>
        )}
      />

      <Modal visible={Boolean(verifyingBooking)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Enter Arrival Verification PIN</Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              Ask the customer for their 4-digit security PIN before beginning work.
            </Text>
            <TextInput
              value={pinCode}
              onChangeText={(txt) => setPinCode(txt.replace(/\D/g, '').slice(0, 4))}
              placeholder="0000"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={4}
              style={[
                styles.pinInput,
                { color: colors.text, backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
              ]}
            />
            <View style={styles.modalBtns}>
              <Button title="Cancel" variant="outline" size="sm" onPress={() => setVerifyingBooking(null)} />
              <Button title="Verify & Start" size="sm" onPress={handleVerifyPin} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: spacing.md },
  header: { marginTop: spacing.md, marginBottom: spacing.lg },
  title: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.xxl },
  subtitle: { fontFamily: typography.fontFamily.medium, fontSize: typography.fontSize.sm, marginTop: 2 },
  listContent: { paddingBottom: spacing.xl },
  card: { marginBottom: spacing.md, padding: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  serviceName: { fontFamily: typography.fontFamily.bold, fontSize: typography.fontSize.md, flex: 1 },
  customerText: { fontFamily: typography.fontFamily.medium, fontSize: typography.fontSize.sm, marginBottom: 4 },
  dateText: { fontFamily: typography.fontFamily.regular, fontSize: typography.fontSize.xs, marginBottom: spacing.xs },
  detailText: { fontSize: 12, marginBottom: 4 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.xs, gap: 8 },
  actionBtn: { marginRight: spacing.xs },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 24, 25, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', maxWidth: 340, borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalSub: { fontSize: 12, lineHeight: 17 },
  pinInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 12,
    textAlign: 'center',
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
});
