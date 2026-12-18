import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import client from '../../services/api/client';
import { instantBookingService } from '../../services/api/instantBookingService';
import { useCustomerLocation } from '../../hooks/useCustomerLocation';
import { useRealtimeBooking } from '../../hooks/useRealtimeBooking';
import { useAuthStore } from '../../stores/authStore';

export const CustomerInstantBookingScreen = () => {
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);

  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [issueSummary, setIssueSummary] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [unitCount, setUnitCount] = useState('1');

  const { location, setManualLocation, locating, error: locError, permissionDenied, captureCurrentLocation } =
    useCustomerLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [formattedAddress, setFormattedAddress] = useState('MG Road, Bengaluru');
  const [landmark, setLandmark] = useState('');
  const [addressInstructions, setAddressInstructions] = useState('');

  const [discovery, setDiscovery] = useState<any>(null);
  const [discovering, setDiscovering] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'ONLINE'>('CASH');
  const [activeRequest, setActiveRequest] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const [catRes, srvRes, addrRes, reqRes] = await Promise.all([
        client.get('/categories'),
        client.get('/services'),
        instantBookingService.listSavedAddresses().catch(() => []),
        instantBookingService.listCustomerRequests().catch(() => []),
      ]);
      const catList = Array.isArray(catRes.data) ? catRes.data : catRes.data?.items || [];
      const srvList = Array.isArray(srvRes.data) ? srvRes.data : srvRes.data?.items || [];
      setCategories(catList);
      setServices(srvList);
      if (catList.length > 0 && !selectedCategoryId) {
        setSelectedCategoryId(catList[0].id);
      }
      setSavedAddresses(Array.isArray(addrRes) ? addrRes : []);
      const openReq = (Array.isArray(reqRes) ? reqRes : []).find(
        (r: any) => !['COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_PROVIDER_FOUND'].includes(r.status),
      );
      if (openReq) {
        setActiveRequest(openReq);
        setStep(5);
      }
    } catch {
      setErrorMsg('Unable to load instant service catalog.');
    }
  }, [selectedCategoryId]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const refreshActiveRequest = useCallback(async () => {
    if (!activeRequest?.id) return;
    try {
      const latest = await instantBookingService.getRequestDetails(activeRequest.id);
      setActiveRequest(latest);
    } catch {
      // ignore transient poll failure
    }
  }, [activeRequest?.id]);

  useRealtimeBooking(
    user?.id,
    activeRequest?.bookingId,
    {
      'instant.booking.updated': () => {
        refreshActiveRequest();
      },
      'instant.location.updated': (coords) => {
        setActiveRequest((prev: any) =>
          prev ? { ...prev, liveTracking: { ...(prev.liveTracking || {}), ...coords, active: true } } : prev,
        );
      },
    },
    activeRequest?.id,
  );

  useEffect(() => {
    if (step !== 5 || !activeRequest?.id) return;
    const timer = setInterval(refreshActiveRequest, 3500);
    return () => clearInterval(timer);
  }, [step, activeRequest?.id, refreshActiveRequest]);

  const activeServices = services.filter((s) => !selectedCategoryId || s.categoryId === selectedCategoryId);
  const selectedService = services.find((s) => s.id === selectedServiceId) || activeServices[0];

  const handleSearchAddress = async () => {
    if (!searchQuery.trim()) return;
    try {
      const res = await instantBookingService.geocode(searchQuery.trim());
      setManualLocation({ latitude: res.latitude, longitude: res.longitude });
      setFormattedAddress(res.formattedAddress || searchQuery.trim());
    } catch {
      setErrorMsg('Address lookup failed. Adjust manual address text or coordinates.');
    }
  };

  const handleDiscover = async () => {
    const coords = location || (await captureCurrentLocation());
    setDiscovering(true);
    setErrorMsg(null);
    try {
      const res = await instantBookingService.discoverNearbyProviders({
        latitude: coords.latitude,
        longitude: coords.longitude,
        categoryId: selectedCategoryId,
        serviceId: selectedService?.id,
      });
      setDiscovery(res);
      setStep(3);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Could not scan nearby providers.');
    } finally {
      setDiscovering(false);
    }
  };

  const handleBookNow = async () => {
    if (!selectedService?.id) {
      setErrorMsg('Please select a service first.');
      return;
    }
    const coords = location || { latitude: 12.9716, longitude: 77.5946 };
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await instantBookingService.createInstantBooking({
        serviceId: selectedService.id,
        issueDescription: [issueSummary.trim() || `${selectedService.name} needed`, issueDetails.trim()]
          .filter(Boolean)
          .join(' — '),
        quantity: Math.max(1, Number(unitCount) || 1),
        latitude: coords.latitude,
        longitude: coords.longitude,
        customerAddress: formattedAddress,
        landmark: landmark.trim() || undefined,
        instructions: addressInstructions.trim() || undefined,
        paymentMethod,
      });
      setActiveRequest(created);
      setStep(5);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to create instant booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!activeRequest?.id) return;
    const postAccept = !['CREATED', 'MATCHING', 'OFFERED', 'EXPIRED', 'NO_PROVIDER_FOUND'].includes(activeRequest.status);
    try {
      const updated = await instantBookingService.cancelRequest(activeRequest.id, 'Cancelled from mobile', false);
      setActiveRequest(updated);
      Alert.alert(
        'Request Cancelled',
        postAccept
          ? 'Cancelled after provider acceptance. Repeated (3x) unexcused cancellations incur a ₹50 surcharge on your next booking.'
          : 'Cancelled free of charge before acceptance.',
      );
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Cancellation failed.');
    }
  };

  const handleRetry = async () => {
    if (!activeRequest?.id) return;
    try {
      const updated = await instantBookingService.retryRequest(activeRequest.id);
      setActiveRequest(updated);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Retry failed.');
    }
  };

  const handleSettle = async (method: 'CASH' | 'ONLINE') => {
    if (!activeRequest?.id) return;
    try {
      const updated = await instantBookingService.settleRequestPayment(activeRequest.id, method);
      setActiveRequest(updated);
      Alert.alert('Payment Updated', `Settlement recorded using ${method}.`);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Payment settlement failed.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>⚡ Book Instantly</Text>
      <Text style={styles.subheading}>On-demand dispatch across 1km → 40km radius • Pay after service</Text>

      {errorMsg ? <Text style={styles.errorBanner}>{errorMsg}</Text> : null}

      {step === 1 && (
        <View style={styles.card}>
          <Text style={styles.stepTitle}>Step 1 — Select Service & Issue</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, selectedCategoryId === cat.id && styles.chipActive]}
                onPress={() => {
                  setSelectedCategoryId(cat.id);
                  setSelectedServiceId('');
                }}
              >
                <Text style={[styles.chipText, selectedCategoryId === cat.id && styles.chipTextActive]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Specific Service (All Instant-Eligible)</Text>
          {activeServices.slice(0, 5).map((srv) => (
            <TouchableOpacity
              key={srv.id}
              style={[styles.serviceRow, selectedService?.id === srv.id && styles.serviceRowActive]}
              onPress={() => setSelectedServiceId(srv.id)}
            >
              <Text style={styles.serviceName}>{srv.name}</Text>
              <Text style={styles.servicePrice}>₹{Number(srv.price || 500).toFixed(0)}</Text>
            </TouchableOpacity>
          ))}

          <Text style={styles.label}>What needs fixing?</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Power outage in kitchen MCB"
            value={issueSummary}
            onChangeText={setIssueSummary}
          />
          <TextInput
            style={[styles.input, { minHeight: 64 }]}
            placeholder="Additional details or units"
            multiline
            value={issueDetails}
            onChangeText={setIssueDetails}
          />
          <TextInput
            style={styles.input}
            placeholder="Units / people"
            keyboardType="numeric"
            value={unitCount}
            onChangeText={setUnitCount}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep(2)}>
            <Text style={styles.primaryBtnText}>Continue to Location</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 2 && (
        <View style={styles.card}>
          <Text style={styles.stepTitle}>Step 2 — Confirm Service Location</Text>
          <TouchableOpacity style={styles.secondaryBtn} onPress={captureCurrentLocation} disabled={locating}>
            <Text style={styles.secondaryBtnText}>{locating ? 'Locating GPS...' : '📍 Use Current GPS Location'}</Text>
          </TouchableOpacity>

          {permissionDenied || locError ? (
            <Text style={styles.warnBanner}>{locError || 'GPS declined — enter address manually or pick saved address.'}</Text>
          ) : null}

          <View style={styles.searchRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="Search neighborhood / street..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            <TouchableOpacity style={styles.smallBtn} onPress={handleSearchAddress}>
              <Text style={styles.smallBtnText}>Search</Text>
            </TouchableOpacity>
          </View>

          {savedAddresses.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {savedAddresses.map((addr) => (
                <TouchableOpacity
                  key={addr.id}
                  style={styles.chip}
                  onPress={() => {
                    if (typeof addr.latitude === 'number' && typeof addr.longitude === 'number' && (addr.latitude !== 0 || addr.longitude !== 0)) {
                      setManualLocation({ latitude: addr.latitude, longitude: addr.longitude });
                    }
                    setFormattedAddress(addr.addressLine || addr.streetAddress || addr.formattedAddress || '');
                    setLandmark(addr.landmark || addr.state || '');
                  }}
                >
                  <Text style={styles.chipText}>{addr.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <Text style={styles.label}>Confirmed Address</Text>
          <TextInput style={styles.input} value={formattedAddress} onChangeText={setFormattedAddress} />
          <TextInput style={styles.input} placeholder="Nearby landmark (optional)" value={landmark} onChangeText={setLandmark} />
          <TextInput
            style={styles.input}
            placeholder="Gate / floor / parking notes"
            value={addressInstructions}
            onChangeText={setAddressInstructions}
          />

          <View style={styles.rowGap}>
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setStep(1)}>
              <Text style={styles.outlineBtnText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handleDiscover} disabled={discovering}>
              <Text style={styles.primaryBtnText}>{discovering ? 'Scanning...' : 'Find Nearby Providers'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {step === 3 && (
        <View style={styles.card}>
          <Text style={styles.stepTitle}>Step 3 — Nearby Providers ({discovery?.searchRadiusKm ?? 5} km)</Text>
          <Text style={styles.privacyNote}>
            Privacy Protected: Exact provider GPS & contact stay hidden until a provider accepts.
          </Text>

          {(discovery?.providers || []).length === 0 ? (
            <Text style={styles.emptyText}>
              No providers currently visible inside {discovery?.searchRadiusKm ?? 5} km — auto-dispatch will expand up to 40 km.
            </Text>
          ) : (
            (discovery?.providers || []).map((p: any) => (
              <View key={p.providerId} style={styles.providerCard}>
                <View>
                  <Text style={styles.providerName}>
                    {p.businessName} {p.isVerified ? '✓' : ''}
                  </Text>
                  <Text style={styles.providerMeta}>
                    ★ {Number(p.ratingAverage || 4.8).toFixed(1)} ({p.ratingCount || 0}) • ~{p.distanceKm} km • ETA{' '}
                    {p.estimatedTravelMinutes} min
                  </Text>
                  {p.activeJobCount > 0 ? (
                    <Text style={styles.queueWarn}>
                      Active job ({p.activeJobCount}/3) • Est. wait +{p.estimatedWaitMinutes} min
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.servicePrice}>₹{Number(p.servicePrice || 500).toFixed(0)}</Text>
              </View>
            ))
          )}

          <View style={styles.rowGap}>
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setStep(2)}>
              <Text style={styles.outlineBtnText}>Change Location</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => setStep(4)}>
              <Text style={styles.primaryBtnText}>Review & Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {step === 4 && (
        <View style={styles.card}>
          <Text style={styles.stepTitle}>Step 4 — Booking Summary</Text>
          <Text style={styles.summaryLine}>Service: {selectedService?.name || 'Instant Service'}</Text>
          <Text style={styles.summaryLine}>Address: {formattedAddress}</Text>
          <Text style={styles.summaryLine}>Base Estimate: ₹{Number(selectedService?.price || 500).toFixed(0)}</Text>
          <Text style={styles.summaryLine}>Urgent Dispatch Fee: ₹50</Text>
          <Text style={styles.summaryLine}>
            Cancellation Policy: Free before accept • ₹50 next-booking fee after 3 unexcused post-accept cancels
          </Text>

          <Text style={styles.label}>Preferred Payment After Service</Text>
          <View style={styles.rowGap}>
            {(['CASH', 'ONLINE'] as const).map((method) => (
              <TouchableOpacity
                key={method}
                style={[styles.chip, paymentMethod === method && styles.chipActive]}
                onPress={() => setPaymentMethod(method)}
              >
                <Text style={[styles.chipText, paymentMethod === method && styles.chipTextActive]}>
                  {method === 'CASH' ? '💵 Cash' : '💳 Online'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.rowGap}>
            <TouchableOpacity style={styles.outlineBtn} onPress={() => setStep(3)}>
              <Text style={styles.outlineBtnText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handleBookNow} disabled={submitting}>
              <Text style={styles.primaryBtnText}>{submitting ? 'Dispatching...' : 'BOOK NOW'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {step === 5 && activeRequest && (
        <View style={styles.card}>
          <Text style={styles.stepTitle}>Live Request Status: {activeRequest.status}</Text>
          {['CREATED', 'MATCHING', 'OFFERED'].includes(activeRequest.status) && (
            <View style={{ alignItems: 'center', paddingVertical: 12 }}>
              <ActivityIndicator size="large" color="#2563eb" />
              <Text style={styles.subheading}>
                Scanning {activeRequest.currentRadiusKm} km radius (Ladder: 1 → 3 → 5 → 10 → 20 → 40 km)
              </Text>
            </View>
          )}

          {activeRequest.assignedProvider && (
            <View style={styles.assignedBox}>
              <Text style={styles.providerName}>Assigned: {activeRequest.assignedProvider.businessName || 'Verified Pro'}</Text>
              <Text style={styles.providerMeta}>
                Est. Total: ₹{Number(activeRequest.estimatedTotal || 550).toFixed(0)} • Wait:{' '}
                {activeRequest.estimatedWaitMinutes || 0} min
              </Text>
              {activeRequest.liveTracking ? (
                <Text style={styles.trackingText}>
                  Live GPS: {activeRequest.liveTracking.latitude?.toFixed(4)},{' '}
                  {activeRequest.liveTracking.longitude?.toFixed(4)} • ETA {activeRequest.liveTracking.estimatedArrivalMinutes} min
                </Text>
              ) : (
                <Text style={styles.privacyNote}>Live tracking active during en-route / service and stops on completion.</Text>
              )}
            </View>
          )}

          <View style={styles.rowGap}>
            {['EXPIRED', 'NO_PROVIDER_FOUND'].includes(activeRequest.status) && (
              <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handleRetry}>
                <Text style={styles.primaryBtnText}>Retry Matching</Text>
              </TouchableOpacity>
            )}
            {!['COMPLETED', 'CANCELLED'].includes(activeRequest.status) && (
              <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={handleCancel}>
                <Text style={styles.primaryBtnText}>Cancel Request</Text>
              </TouchableOpacity>
            )}
          </View>

          {activeRequest.status === 'COMPLETED' && (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.label}>Settle After Service</Text>
              <View style={styles.rowGap}>
                <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => handleSettle('ONLINE')}>
                  <Text style={styles.primaryBtnText}>Pay Online</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => handleSettle('CASH')}>
                  <Text style={styles.secondaryBtnText}>Pay Cash</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#F6F3EC', flexGrow: 1 },
  heading: { fontSize: 22, fontWeight: '800', color: '#141416' },
  subheading: { fontSize: 13, color: '#66635B', marginTop: 4, marginBottom: 12 },
  errorBanner: { backgroundColor: '#fee2e2', color: '#991b1b', padding: 10, borderRadius: 10, marginBottom: 10 },
  warnBanner: { backgroundColor: '#fef3c7', color: '#92400e', padding: 10, borderRadius: 10, marginVertical: 8 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E5DFD3' },
  stepTitle: { fontSize: 17, fontWeight: '800', color: '#141416', marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', color: '#44403C', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#DDD6C8',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#FAF8F4',
  },
  chipRow: { flexDirection: 'row', marginVertical: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5DFD3',
    marginRight: 8,
    backgroundColor: '#FAF8F4',
  },
  chipActive: { backgroundColor: '#141416', borderColor: '#141416' },
  chipText: { fontSize: 13, color: '#141416', fontWeight: '600' },
  chipTextActive: { color: '#FAF8F4' },
  serviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5DFD3',
    marginBottom: 8,
  },
  serviceRowActive: { borderColor: '#E14D2A', backgroundColor: '#FFF1ED' },
  serviceName: { fontSize: 14, fontWeight: '700', color: '#141416' },
  servicePrice: { fontSize: 14, fontWeight: '800', color: '#0D9488' },
  primaryBtn: { backgroundColor: '#E14D2A', padding: 14, borderRadius: 999, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  secondaryBtn: { backgroundColor: '#e2e8f0', padding: 12, borderRadius: 8, alignItems: 'center', marginVertical: 6 },
  secondaryBtnText: { color: '#0f172a', fontWeight: '700', fontSize: 13 },
  outlineBtn: { borderWidth: 1, borderColor: '#cbd5e1', padding: 13, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  outlineBtnText: { color: '#334155', fontWeight: '600' },
  dangerBtn: { backgroundColor: '#dc2626', padding: 13, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  smallBtn: { backgroundColor: '#0f172a', paddingHorizontal: 14, justifyContent: 'center', borderRadius: 8, marginLeft: 8 },
  smallBtnText: { color: '#fff', fontWeight: '700' },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  rowGap: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 8 },
  privacyNote: { fontSize: 12, color: '#0369a1', backgroundColor: '#e0f2fe', padding: 8, borderRadius: 6, marginBottom: 10 },
  emptyText: { fontSize: 13, color: '#64748b', marginVertical: 8 },
  providerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    marginBottom: 8,
  },
  providerName: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  providerMeta: { fontSize: 12, color: '#475569', marginTop: 2 },
  queueWarn: { fontSize: 12, color: '#b45309', marginTop: 2 },
  summaryLine: { fontSize: 13, color: '#1e293b', marginBottom: 6 },
  assignedBox: { backgroundColor: '#ecfdf5', padding: 12, borderRadius: 8, marginVertical: 10 },
  trackingText: { fontSize: 12, color: '#047857', marginTop: 4, fontWeight: '600' },
});
