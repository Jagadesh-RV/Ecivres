import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import { client } from '../../lib/axios';
import { useAppTheme } from '../../stores/themeStore';

export const CustomerAddressesScreen: React.FC = () => {
  const { colors } = useAppTheme('customer');
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [label, setLabel] = useState('Home');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const res = await client.get('/users/addresses');
      setAddresses(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to fetch addresses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const resetForm = () => {
    setLabel('Home');
    setStreetAddress('');
    setCity('');
    setState('');
    setPostalCode('');
    setIsDefault(false);
  };

  const handleSave = async () => {
    if (!streetAddress.trim() || !city.trim()) {
      Alert.alert('Missing Information', 'Please enter at least street address and city.');
      return;
    }

    try {
      setSaving(true);
      await client.post('/users/addresses', {
        label: label.trim() || 'Home',
        streetAddress: streetAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        isDefault,
      });
      resetForm();
      setModalOpen(false);
      await fetchAddresses();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save address');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Address', 'Are you sure you want to delete this address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await client.delete(`/users/addresses/${id}`);
            fetchAddresses();
          } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to delete address');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.text }]}>Saved Locations</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Save your home, work, or service locations
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => setModalOpen(true)}
          >
            <Text style={[styles.addBtnText, { color: colors.onPrimary }]}>+ Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={addresses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={[styles.emptyContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No saved addresses yet</Text>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Tap + Add to save your first service location.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const line = item.streetAddress || item.addressLine || '';
          const stateOrLandmark = item.state || item.landmark || '';
          const locality = [item.city, stateOrLandmark, item.postalCode].filter(Boolean).join(', ');
          return (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <View style={styles.badgesRow}>
                  <Text style={[styles.badge, { color: colors.primary, backgroundColor: colors.primarySoft }]}>
                    {item.label || 'Home'}
                  </Text>
                  {item.isDefault && (
                    <Text style={[styles.defaultBadge, { color: colors.success, backgroundColor: colors.successSoft }]}>
                      Default
                    </Text>
                  )}
                </View>
                <TouchableOpacity onPress={() => handleDelete(item.id)}>
                  <Text style={[styles.deleteText, { color: colors.danger }]}>Delete</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.addressText, { color: colors.text }]}>{line}</Text>
              {locality ? (
                <Text style={[styles.cityText, { color: colors.textMuted }]}>{locality}</Text>
              ) : null}
            </View>
          );
        }}
      />

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add New Service Address</Text>

            <View style={styles.labelRow}>
              {['Home', 'Office', 'Apartment', 'Other'].map((opt) => {
                const active = label === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setLabel(opt)}
                    style={[
                      styles.labelChip,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700' }}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="Street address, flat no., area"
              placeholderTextColor={colors.textMuted}
              value={streetAddress}
              onChangeText={setStreetAddress}
            />
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="City"
              placeholderTextColor={colors.textMuted}
              value={city}
              onChangeText={setCity}
            />
            <View style={styles.rowInputs}>
              <TextInput
                style={[styles.input, styles.halfInput, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
                placeholder="State / Landmark"
                placeholderTextColor={colors.textMuted}
                value={state}
                onChangeText={setState}
              />
              <TextInput
                style={[styles.input, styles.halfInput, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
                placeholder="Postal code"
                placeholderTextColor={colors.textMuted}
                value={postalCode}
                onChangeText={setPostalCode}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.textSecondary }]}>Set as default address</Text>
              <Switch value={isDefault} onValueChange={setIsDefault} />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                onPress={() => {
                  resetForm();
                  setModalOpen(false);
                }}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={{ color: colors.onPrimary, fontWeight: '700' }}>
                  {saving ? 'Saving...' : 'Save Address'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1 },
  header: { padding: 16, borderBottomWidth: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerText: { flex: 1 },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 3 },
  addBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  addBtnText: { fontSize: 12, fontWeight: '800' },
  listContent: { padding: 16 },
  emptyContainer: { padding: 28, alignItems: 'center', borderRadius: 16, borderWidth: 1 },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  emptyText: { fontSize: 13, textAlign: 'center' },
  card: { borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badgesRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  badge: { fontSize: 11, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  defaultBadge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  deleteText: { fontSize: 12, fontWeight: '700' },
  addressText: { fontSize: 14, fontWeight: '700' },
  cityText: { fontSize: 12, marginTop: 3 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 18 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  labelRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  labelChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  rowInputs: { flexDirection: 'row', gap: 10 },
  halfInput: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { fontSize: 13, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  saveBtn: { flex: 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
});
