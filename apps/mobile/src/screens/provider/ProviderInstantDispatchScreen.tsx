import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { instantBookingService, ProviderOnlineStatus } from '../../services/api/instantBookingService';
import { useProviderLocationBroadcaster } from '../../hooks/useProviderLocationBroadcaster';
import { useRealtimeBooking } from '../../hooks/useRealtimeBooking';
import {
  registerDeviceForInstantAlerts,
  startUrgentOfferAlert,
  stopUrgentOfferAlert,
} from '../../services/notifications/instantAlertService';
import { useAuthStore } from '../../stores/authStore';

export const ProviderInstantDispatchScreen = () => {
  const user = useAuthStore((s) => s.user);
  const [dashboard, setDashboard] = useState<any>(null);
  const [onlineStatus, setOnlineStatus] = useState<ProviderOnlineStatus>('OFFLINE');
  const [available24x7, setAvailable24x7] = useState(false);
  const [countdownSec, setCountdownSec] = useState(0);
  const [busyAction, setBusyAction] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await instantBookingService.getProviderDashboard();
      setDashboard(data);
      if (data?.availability?.onlineStatus) {
        setOnlineStatus(data.availability.onlineStatus);
      }
      if (typeof data?.availability?.available24x7 === 'boolean') {
        setAvailable24x7(data.availability.available24x7);
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    registerDeviceForInstantAlerts().catch(() => {});
  }, [loadDashboard]);

  const activeOffers = dashboard?.pendingOffers || [];
  const activeQueue = dashboard?.activeJobs || [];
  const urgentOffer = activeOffers[0] || null;
  const hasActiveJob = activeQueue.length > 0;

  useRealtimeBooking(user?.id, undefined, {
    'instant.offer.received': () => {
      loadDashboard();
    },
    'instant.offer.withdrawn': () => {
      stopUrgentOfferAlert();
      loadDashboard();
    },
    'instant.booking.updated': () => {
      loadDashboard();
    },
  });

  useEffect(() => {
    const timer = setInterval(loadDashboard, 4000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  // Trigger urgent ringtone/vibration alert + countdown when a pending offer is present
  useEffect(() => {
    if (!urgentOffer?.offerId) {
      stopUrgentOfferAlert();
      setCountdownSec(0);
      return;
    }

    const cleanup = startUrgentOfferAlert(urgentOffer.offerId);
    const updateRemaining = () => {
      const expiresMs = new Date(urgentOffer.expiresAt).getTime();
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      setCountdownSec(rem);
      if (rem === 0) {
        stopUrgentOfferAlert(urgentOffer.offerId);
      }
    };
    updateRemaining();
    const tick = setInterval(updateRemaining, 1000);

    return () => {
      clearInterval(tick);
      cleanup();
    };
  }, [urgentOffer?.offerId, urgentOffer?.expiresAt]);

  const { lastSyncedAt, lastCoords } = useProviderLocationBroadcaster({
    isOnline: onlineStatus === 'ONLINE',
    hasActiveJob,
    terminalReached: false,
  });

  const handleToggleOnline = async (value: boolean) => {
    const nextStatus: ProviderOnlineStatus = value ? 'ONLINE' : 'OFFLINE';
    setOnlineStatus(nextStatus);
    try {
      await instantBookingService.updateProviderAvailability({
        onlineStatus: nextStatus,
        available24x7,
        maxConcurrentJobs: 3,
        instantBookingEnabled: true,
      });
      await loadDashboard();
    } catch {
      Alert.alert('Status Error', 'Could not update dispatch availability.');
    }
  };

  const handleToggle24x7 = async (value: boolean) => {
    setAvailable24x7(value);
    try {
      await instantBookingService.updateProviderAvailability({
        onlineStatus,
        available24x7: value,
      });
    } catch {
      // ignore
    }
  };

  const handleAcceptOffer = async (offerId: string) => {
    setBusyAction(true);
    stopUrgentOfferAlert(offerId);
    try {
      await instantBookingService.acceptOffer(offerId);
      await loadDashboard();
    } catch (err: any) {
      Alert.alert('Offer Unavailable', err?.response?.data?.message || 'Already accepted or expired.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeclineOffer = async (offerId: string) => {
    setBusyAction(true);
    stopUrgentOfferAlert(offerId);
    try {
      await instantBookingService.declineOffer(offerId, 'Provider declined on mobile');
      await loadDashboard();
    } finally {
      setBusyAction(false);
    }
  };

  const handleAdvanceStatus = async (requestId: string, nextStatus: any) => {
    try {
      await instantBookingService.updateDispatchStatus(requestId, nextStatus);
      await loadDashboard();
    } catch (err: any) {
      Alert.alert('Update Failed', err?.response?.data?.message || 'Could not update booking state.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>⚡ Instant Dispatch Console</Text>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.cardTitle}>Go Online for Instant Jobs</Text>
            <Text style={styles.meta}>Status: {onlineStatus} • Max Queue: {activeQueue.length}/3</Text>
          </View>
          <Switch value={onlineStatus === 'ONLINE'} onValueChange={handleToggleOnline} />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.meta}>24/7 Dispatch Override</Text>
          <Switch value={available24x7} onValueChange={handleToggle24x7} />
        </View>

        <Text style={styles.gpsText}>
          GPS Sync: {lastSyncedAt ? `${lastCoords.latitude.toFixed(4)}, ${lastCoords.longitude.toFixed(4)}` : 'Standby'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Active Queued Jobs ({activeQueue.length} / 3)</Text>
        {activeQueue.length === 0 ? (
          <Text style={styles.meta}>No active instant jobs yet.</Text>
        ) : (
          activeQueue.map((job: any) => (
            <View key={job.id} style={styles.queueCard}>
              <Text style={styles.jobTitle}>{job.issueDescription || job.service?.name}</Text>
              <Text style={styles.meta}>
                Status: {job.status} • Wait +{job.estimatedWaitMinutes || 0} min • Payout ₹
                {Number(job.estimatedTotal || 0).toFixed(0)}
              </Text>
              <Text style={styles.meta}>Address: {job.customerAddress}</Text>
              <View style={styles.btnRow}>
                {job.status === 'ACCEPTED' && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleAdvanceStatus(job.id, 'PROVIDER_EN_ROUTE')}
                  >
                    <Text style={styles.actionText}>Start Travel</Text>
                  </TouchableOpacity>
                )}
                {job.status === 'PROVIDER_EN_ROUTE' && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleAdvanceStatus(job.id, 'ARRIVED')}
                  >
                    <Text style={styles.actionText}>Mark Arrived</Text>
                  </TouchableOpacity>
                )}
                {job.status === 'ARRIVED' && (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleAdvanceStatus(job.id, 'SERVICE_IN_PROGRESS')}
                  >
                    <Text style={styles.actionText}>Start Work</Text>
                  </TouchableOpacity>
                )}
                {job.status === 'SERVICE_IN_PROGRESS' && (
                  <TouchableOpacity
                    style={styles.completeBtn}
                    onPress={() => handleAdvanceStatus(job.id, 'COMPLETED')}
                  >
                    <Text style={styles.actionText}>Complete Job</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </View>

      {/* Full-Screen Urgent Incoming Request Overlay */}
      <Modal visible={Boolean(urgentOffer)} animationType="slide" transparent={false}>
        <View style={styles.urgentContainer}>
          <Text style={styles.urgentBadge}>URGENT INSTANT SERVICE REQUEST</Text>
          <Text style={styles.urgentCategory}>{urgentOffer?.categoryName || 'Service Request'}</Text>
          <Text style={styles.urgentSummary}>{urgentOffer?.issueDescription}</Text>

          <View style={styles.urgentMetrics}>
            <Text style={styles.urgentMetricLine}>Distance: {urgentOffer?.distanceKm} km</Text>
            <Text style={styles.urgentMetricLine}>Estimated travel: {urgentOffer?.estimatedTravelMinutes} mins</Text>
            {urgentOffer?.estimatedWaitMinutes > 0 && (
              <Text style={styles.urgentMetricLine}>Customer queue wait: +{urgentOffer.estimatedWaitMinutes} mins</Text>
            )}
            <Text style={styles.urgentPayout}>Estimated payout: ₹{Number(urgentOffer?.indicativePayout || 0).toFixed(0)}</Text>
            <Text style={styles.urgentTimer}>Request expires in: {countdownSec}s</Text>
          </View>

          <Text style={styles.urgentArea}>Area: {urgentOffer?.approximateArea || 'Nearby Customer'}</Text>

          <View style={styles.urgentActions}>
            <TouchableOpacity
              style={styles.declineBigBtn}
              disabled={busyAction}
              onPress={() => urgentOffer && handleDeclineOffer(urgentOffer.offerId)}
            >
              <Text style={styles.bigBtnText}>DECLINE</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.acceptBigBtn}
              disabled={busyAction}
              onPress={() => urgentOffer && handleAcceptOffer(urgentOffer.offerId)}
            >
              <Text style={styles.bigBtnText}>ACCEPT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#F6F3EC', flexGrow: 1 },
  heading: { fontSize: 22, fontWeight: '800', color: '#141416', marginBottom: 12 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#E5DFD3' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#141416' },
  meta: { fontSize: 13, color: '#66635B', marginTop: 4 },
  gpsText: { fontSize: 12, color: '#0D9488', marginTop: 8, fontWeight: '700' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  queueCard: { borderWidth: 1, borderColor: '#E5DFD3', backgroundColor: '#FAF8F4', borderRadius: 12, padding: 12, marginTop: 10 },
  jobTitle: { fontSize: 15, fontWeight: '700', color: '#141416' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { backgroundColor: '#141416', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  completeBtn: { backgroundColor: '#0D9488', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  actionText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  urgentContainer: { flex: 1, backgroundColor: '#121316', padding: 24, justifyContent: 'center' },
  urgentBadge: { color: '#FF8A6B', fontSize: 13, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  urgentCategory: { color: '#FAF8F4', fontSize: 28, fontWeight: '800', marginBottom: 6 },
  urgentSummary: { color: '#C5C1B8', fontSize: 16, marginBottom: 20 },
  urgentMetrics: { backgroundColor: '#1B1D22', borderWidth: 1, borderColor: '#2A2C34', padding: 18, borderRadius: 16, marginBottom: 16 },
  urgentMetricLine: { color: '#FAF8F4', fontSize: 16, marginBottom: 6 },
  urgentPayout: { color: '#5EEAD4', fontSize: 22, fontWeight: '800', marginTop: 6 },
  urgentTimer: { color: '#FF8A6B', fontSize: 16, fontWeight: '700', marginTop: 8 },
  urgentArea: { color: '#A19E95', fontSize: 14, marginBottom: 28 },
  urgentActions: { flexDirection: 'row', gap: 14 },
  declineBigBtn: { flex: 1, backgroundColor: '#D92D20', paddingVertical: 18, borderRadius: 999, alignItems: 'center' },
  acceptBigBtn: { flex: 1, backgroundColor: '#0D9488', paddingVertical: 18, borderRadius: 999, alignItems: 'center' },
  bigBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
});
