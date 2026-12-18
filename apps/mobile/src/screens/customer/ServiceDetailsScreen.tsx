import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  TextInput,
  Image,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Star } from 'lucide-react-native';
import { serviceService } from '../../services/api/serviceService';
import { bookingService } from '../../services/api/bookingService';
import { reviewService } from '../../services/api/reviewService';
import { useLocationPermission } from '../../hooks/useLocationPermission';
import { useAppTheme } from '../../stores/themeStore';
import { Service } from '../../types';
import client from '../../services/api/client';

export const ServiceDetailsScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { serviceId } = route.params;
  const { colors } = useAppTheme('customer');
  const { requestPermission } = useLocationPermission();

  const [service, setService] = useState<Service | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);

  // Form fields matching Web scheduled booking
  const [bookingDate, setBookingDate] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [serviceAddress, setServiceAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [instructions, setInstructions] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(undefined);
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'CASH'>('ONLINE');
  const [repeatFrequency, setRepeatFrequency] = useState<'ONE_TIME' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'>('ONE_TIME');
  const [repeatCount, setRepeatCount] = useState(3);
  const [addressQuery, setAddressQuery] = useState('');
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [locating, setLocating] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);

  const fetchServiceDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [data, revs, addrs] = await Promise.all([
        serviceService.getServiceById(serviceId),
        reviewService.getServiceReviews(serviceId).catch(() => []),
        client.get('/users/addresses').then((r) => r.data).catch(() => []),
      ]);
      setService(data);
      setReviews(Array.isArray(revs) ? revs : []);
      const list = Array.isArray(addrs) ? addrs : [];
      setSavedAddresses(list);
      const def = list.find((a: any) => a.isDefault) || list[0];
      if (def) {
        setSelectedAddressId(def.id);
        setServiceAddress(
          [def.streetAddress || def.addressLine, def.city, def.postalCode].filter(Boolean).join(', '),
        );
        setLandmark(def.landmark || def.state || '');
        if (typeof def.latitude === 'number' && typeof def.longitude === 'number' && (def.latitude !== 0 || def.longitude !== 0)) {
          setLatitude(def.latitude);
          setLongitude(def.longitude);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Service is no longer available');
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    fetchServiceDetails();
  }, [fetchServiceDetails]);

  const handleUseGps = async () => {
    setLocating(true);
    try {
      const ok = await requestPermission('CUSTOMER');
      if (!ok) return;
      const geo = (globalThis as any)?.navigator?.geolocation;
      if (!geo) {
        Alert.alert('GPS Unavailable', 'Please enter your address or pick a saved address.');
        return;
      }
      geo.getCurrentPosition(
        async (pos: any) => {
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          setLatitude(lat);
          setLongitude(lng);
          setSelectedAddressId(undefined);
          try {
            const resp = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
            );
            if (resp.ok) {
              const info = await resp.json();
              if (info?.display_name) setServiceAddress(info.display_name);
            }
          } catch {
            // Keep manual text if reverse geocoding unavailable
          } finally {
            setLocating(false);
          }
        },
        () => {
          Alert.alert('Location Error', 'Could not read GPS coordinates. Enter address manually.');
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 10000 },
      );
    } catch {
      setLocating(false);
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    if (photoUrls.length >= 4) {
      Alert.alert('Limit Reached', 'You can attach up to 4 photos per booking.');
      return;
    }
    setPhotoUrls((prev) => [...prev, trimmed]);
    setPhotoUrlInput('');
  };

  const handleBookService = async () => {
    if (!bookingDate.trim()) {
      Alert.alert('Missing Info', 'Please enter a preferred date and time (e.g. 2026-12-20 10:00).');
      return;
    }
    const parsedDate = new Date(bookingDate.trim().replace(' ', 'T'));
    if (Number.isNaN(parsedDate.getTime())) {
      Alert.alert('Invalid Date', 'Enter date & time in YYYY-MM-DD HH:MM format.');
      return;
    }
    if (!problemDescription.trim() || problemDescription.trim().length < 5) {
      Alert.alert('Missing Info', 'Please describe the problem or work needed.');
      return;
    }
    if (!serviceAddress.trim()) {
      Alert.alert('Missing Info', 'Please enter or select your service address.');
      return;
    }

    try {
      setBookingLoading(true);
      const basePayload = {
        serviceId,
        scheduledAt: parsedDate.toISOString(),
        problemDescription: problemDescription.trim(),
        photoUrls,
        serviceAddress: serviceAddress.trim(),
        landmark: landmark.trim() || undefined,
        instructions: instructions.trim() || undefined,
        ...(latitude !== undefined && longitude !== undefined ? { latitude, longitude } : {}),
        ...(selectedAddressId ? { addressId: selectedAddressId } : {}),
        paymentMethod,
      };
      if (repeatFrequency === 'ONE_TIME') {
        await bookingService.createBooking(basePayload as any);
        Alert.alert('Success', 'Scheduled booking submitted with problem details and location!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        await client.post('/bookings/recurring', {
          ...basePayload,
          frequency: repeatFrequency,
          occurrences: repeatCount,
        });
        Alert.alert('Success', `${repeatCount} ${repeatFrequency.toLowerCase()} bookings scheduled!`, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (err: any) {
      Alert.alert('Booking Failed', err.response?.data?.message || err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
        <TouchableOpacity onPress={fetchServiceDetails}>
          <Text style={[styles.retry, { color: colors.primary }]}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (!service) return null;

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.category, { color: colors.primary }]}>{service.category?.name}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{service.name}</Text>
      </View>

      <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {service.description || 'No description available.'}
        </Text>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textMuted }]}>Price</Text>
          <Text style={[styles.value, { color: colors.text }]}>₹{service.price.toFixed(2)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textMuted }]}>Duration</Text>
          <Text style={[styles.value, { color: colors.text }]}>{service.duration} mins</Text>
        </View>
      </View>

      {service.provider && (
        <TouchableOpacity
          style={[styles.providerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.navigate('ProviderDetails', { providerId: service.provider?.id })}
        >
          <Text style={[styles.providerLabel, { color: colors.textMuted }]}>Provided By</Text>
          <Text style={[styles.providerName, { color: colors.text }]}>
            {service.provider.businessName || service.provider.userId}
          </Text>
          <Text style={[styles.viewProfile, { color: colors.primary }]}>View Profile →</Text>
        </TouchableOpacity>
      )}

      <View style={[styles.bookingSection, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Schedule Appointment</Text>

        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Preferred Date &amp; Time *</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
          placeholder="YYYY-MM-DD HH:MM (e.g. 2026-12-20 10:30)"
          placeholderTextColor={colors.textMuted}
          value={bookingDate}
          onChangeText={setBookingDate}
        />

        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
          Describe Problem / Work Needed *
        </Text>
        <TextInput
          style={[styles.input, styles.textArea, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
          placeholder="Explain the issue, symptoms, room or equipment details..."
          placeholderTextColor={colors.textMuted}
          value={problemDescription}
          onChangeText={setProblemDescription}
          multiline
          numberOfLines={3}
        />

        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
          Attach Issue Photo URL (Optional, up to 4)
        </Text>
        <View style={styles.inlineRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0, borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
            placeholder="https://... (image link)"
            placeholderTextColor={colors.textMuted}
            value={photoUrlInput}
            onChangeText={setPhotoUrlInput}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
            onPress={handleAddPhotoUrl}
          >
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>Attach</Text>
          </TouchableOpacity>
        </View>

        {photoUrls.length > 0 && (
          <View style={styles.photoPreviewRow}>
            {photoUrls.map((url, idx) => (
              <TouchableOpacity
                key={`${idx}-${url}`}
                onPress={() => setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))}
                style={[styles.photoThumbWrap, { borderColor: colors.border }]}
              >
                <Image source={{ uri: url }} style={styles.photoThumb} />
                <Text style={styles.removeTag}>✕</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.inlineHeader}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginBottom: 0 }]}>
            Service Address &amp; Location *
          </Text>
          <TouchableOpacity onPress={handleUseGps} disabled={locating}>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>
              {locating ? 'Locating...' : 'Use Current GPS'}
            </Text>
          </TouchableOpacity>
        </View>

        {savedAddresses.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {savedAddresses.map((addr) => {
              const active = selectedAddressId === addr.id;
              return (
                <TouchableOpacity
                  key={addr.id}
                  onPress={() => {
                    setSelectedAddressId(addr.id);
                    setServiceAddress(
                      [addr.streetAddress || addr.addressLine, addr.city, addr.postalCode].filter(Boolean).join(', '),
                    );
                    setLandmark(addr.landmark || addr.state || '');
                    if (typeof addr.latitude === 'number' && typeof addr.longitude === 'number' && (addr.latitude !== 0 || addr.longitude !== 0)) {
                      setLatitude(addr.latitude);
                      setLongitude(addr.longitude);
                    }
                  }}
                  style={[
                    styles.addrChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 12, fontWeight: '700' }}>
                    {addr.label}: {addr.streetAddress || addr.addressLine}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.inlineRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0, borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
            placeholder="Search street, area, or city on OpenStreetMap"
            placeholderTextColor={colors.textMuted}
            value={addressQuery}
            onChangeText={setAddressQuery}
          />
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
            disabled={searchingAddress}
            onPress={async () => {
              const q = addressQuery.trim();
              if (!q) return;
              setSearchingAddress(true);
              try {
                const resp = await fetch(
                  `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`,
                );
                const items = resp.ok ? await resp.json() : [];
                if (Array.isArray(items) && items[0]) {
                  setLatitude(Number(parseFloat(items[0].lat).toFixed(6)));
                  setLongitude(Number(parseFloat(items[0].lon).toFixed(6)));
                  setSelectedAddressId(undefined);
                  if (items[0].display_name) setServiceAddress(items[0].display_name);
                } else {
                  Alert.alert('Not found', 'Try a nearby street, junction, or city.');
                }
              } catch {
                Alert.alert('Map Lookup Unavailable', 'Enter your street address manually below.');
              } finally {
                setSearchingAddress(false);
              }
            }}
          >
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
              {searchingAddress ? '...' : 'Pin'}
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
          placeholder="Door no., street name, area, city, postal code"
          placeholderTextColor={colors.textMuted}
          value={serviceAddress}
          onChangeText={setServiceAddress}
        />

        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
          placeholder="Nearby landmark (optional)"
          placeholderTextColor={colors.textMuted}
          value={landmark}
          onChangeText={setLandmark}
        />

        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
          placeholder="Gate / floor / access notes (optional)"
          placeholderTextColor={colors.textMuted}
          value={instructions}
          onChangeText={setInstructions}
        />

        {latitude !== undefined && longitude !== undefined && (
          <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '600', marginBottom: 12 }}>
            GPS Pin attached: {latitude}, {longitude}
          </Text>
        )}

        <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 10 }]}>Repeat Schedule</Text>
        <View style={styles.inlineRow}>
          {(['ONE_TIME', 'WEEKLY', 'BIWEEKLY', 'MONTHLY'] as const).map((freq) => {
            const active = repeatFrequency === freq;
            return (
              <TouchableOpacity
                key={freq}
                onPress={() => setRepeatFrequency(freq)}
                style={[
                  styles.payChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 11, fontWeight: '700' }}>
                  {freq === 'ONE_TIME' ? 'Once' : freq === 'WEEKLY' ? 'Weekly' : freq === 'BIWEEKLY' ? 'Bi-weekly' : 'Monthly'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {repeatFrequency !== 'ONE_TIME' && (
          <View style={styles.inlineRow}>
            {[2, 3, 4, 6].map((cnt) => {
              const active = repeatCount === cnt;
              return (
                <TouchableOpacity
                  key={cnt}
                  onPress={() => setRepeatCount(cnt)}
                  style={[
                    styles.smallBtn,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={{ color: active ? colors.onPrimary : colors.text, fontSize: 11, fontWeight: '700' }}>
                    {cnt} visits
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 10 }]}>Payment Preference</Text>
        <View style={styles.inlineRow}>
          {(['ONLINE', 'CASH'] as const).map((method) => {
            const active = paymentMethod === method;
            return (
              <TouchableOpacity
                key={method}
                onPress={() => setPaymentMethod(method)}
                style={[
                  styles.payChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.onPrimary : colors.text, fontWeight: '700', fontSize: 12 }}>
                  {method === 'ONLINE' ? 'Pay Online' : 'Cash After Service'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[styles.bookButton, { backgroundColor: colors.primary }]}
          onPress={handleBookService}
          disabled={bookingLoading}
        >
          {bookingLoading ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={[styles.bookButtonText, { color: colors.onPrimary }]}>CONFIRM SCHEDULED BOOKING</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.reviewsSection}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Reviews ({reviews.length})</Text>
        {reviews.length === 0 ? (
          <Text style={[styles.noReviews, { color: colors.textMuted }]}>No reviews yet.</Text>
        ) : (
          reviews.map((review) => (
            <View key={review.id} style={[styles.reviewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.reviewHeader}>
                <Text style={[styles.reviewerName, { color: colors.text }]}>
                  {review.author?.customerProfile?.firstName} {review.author?.customerProfile?.lastName}
                </Text>
                <View style={styles.stars}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={14}
                      color={star <= review.rating ? '#FBBF24' : '#D1D5DB'}
                      fill={star <= review.rating ? '#FBBF24' : 'transparent'}
                    />
                  ))}
                </View>
              </View>
              {review.comment && (
                <Text style={[styles.reviewComment, { color: colors.textSecondary }]}>{review.comment}</Text>
              )}
              <Text style={[styles.reviewDate, { color: colors.textMuted }]}>
                {new Date(review.createdAt).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { marginBottom: 10 },
  retry: { fontWeight: 'bold' },
  container: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  category: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  detailsCard: { padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 16 },
  description: { fontSize: 14, lineHeight: 21, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { fontSize: 14 },
  value: { fontSize: 15, fontWeight: '800' },
  providerCard: { padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 16 },
  providerLabel: { fontSize: 11, textTransform: 'uppercase', marginBottom: 4, fontWeight: '700' },
  providerName: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  viewProfile: { fontSize: 13, fontWeight: '700' },
  bookingSection: { marginBottom: 24, padding: 16, borderRadius: 18, borderWidth: 1 },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 12 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  inlineRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 },
  inlineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, marginTop: 4 },
  smallBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 11 },
  photoPreviewRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  photoThumbWrap: { position: 'relative', width: 64, height: 64, borderRadius: 10, overflow: 'hidden', borderWidth: 1 },
  photoThumb: { width: '100%', height: '100%' },
  removeTag: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.7)',
    color: '#fff',
    fontSize: 10,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  chipRow: { flexDirection: 'row', marginBottom: 10 },
  addrChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  payChip: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  bookButton: { padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 4 },
  bookButtonText: { fontSize: 14, fontWeight: '800', letterSpacing: 0.6 },
  reviewsSection: { marginBottom: 32 },
  noReviews: { fontStyle: 'italic' },
  reviewCard: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  reviewerName: { fontWeight: '700' },
  stars: { flexDirection: 'row' },
  reviewComment: { marginBottom: 6 },
  reviewDate: { fontSize: 11 },
});
