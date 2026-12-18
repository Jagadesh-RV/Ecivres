import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../stores/authStore';
import { reviewService } from '../../services/api/reviewService';
import { serviceService } from '../../services/api/serviceService';
import { bookingService } from '../../services/api/bookingService';
import { useAppTheme } from '../../stores/themeStore';
import { ThemeModeSelector } from '../../components/ui';
import { EcivreSEmblemSvg } from '../../components/brand/EcivreSLogo';

export const ProviderDashboard = () => {
  const logout = useAuthStore(state => state.logout);
  const user = useAuthStore(state => state.user);
  const navigation = useNavigation<any>();
  const { colors } = useAppTheme('provider');
  const [stats, setStats] = useState({ averageRating: 0, totalReviews: 0 });
  const [services, setServices] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      if (user?.id) {
        const statsData = await reviewService.getProviderStats(user.id);
        setStats(statsData);

        if (user?.providerProfile?.id) {
          const servicesData = await serviceService.getAllServices({ providerId: user.providerProfile.id });
          setServices(servicesData);

          const bookingsData = await bookingService.getProviderBookings();
          setBookings(bookingsData);
        }
      }
    } catch (err) {
      console.log('Could not load provider dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptBooking = async (id: string) => {
    try {
      setLoading(true);
      await bookingService.updateBookingStatus(id, 'CONFIRMED');
      await fetchData();
    } catch (err) {
      console.log('Failed to accept booking');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectBooking = async (id: string) => {
    try {
      setLoading(true);
      await bookingService.updateBookingStatus(id, 'CANCELLED');
      await fetchData();
    } catch (err) {
      console.log('Failed to reject booking');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const pendingBookings = bookings.filter(b => b.status === 'PENDING');

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerCard, { backgroundColor: '#252B2C' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={[styles.headerBadge, { marginBottom: 0, color: '#A2BD98' }]}>PROVIDER · SAGE &amp; MOSS</Text>
          <EcivreSEmblemSvg size={32} tone="dark" />
        </View>
        <Text style={styles.welcomeText}>Welcome back!</Text>
        <Text style={styles.emailText}>{user?.email}</Text>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.dispatchHeroBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('ProviderInstantDispatch')}
        >
          <Text style={[styles.dispatchHeroBtnText, { color: colors.onPrimary }]}>Open Instant Dispatch Console</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={[styles.statValue, { color: colors.text }]}>{stats.averageRating.toFixed(1)}</Text>}
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Avg Rating</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={[styles.statValue, { color: colors.text }]}>{stats.totalReviews}</Text>}
          <Text style={styles.statLabel}>Total Reviews</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.card}
        onPress={() => navigation.navigate('ProviderBookings')}
      >
        <Text style={styles.cardTitle}>Manage Bookings</Text>
        <Text style={styles.cardDescription}>View incoming requests and upcoming appointments.</Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pending Booking Requests</Text>
        {pendingBookings.length === 0 ? (
          <Text style={styles.emptyText}>No pending requests at the moment.</Text>
        ) : (
          pendingBookings.map(booking => (
            <View key={booking.id} style={styles.bookingItem}>
              <View style={styles.bookingDetails}>
                <Text style={styles.bookingService}>{booking.service?.name}</Text>
                <Text style={styles.bookingTime}>
                  {new Date(booking.scheduledAt).toLocaleString()}
                </Text>
                <Text style={styles.bookingCustomer}>
                  Customer: {booking.customer?.email}
                </Text>
              </View>
              <View style={styles.actionContainer}>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.acceptBtn]} 
                  onPress={() => handleAcceptBooking(booking.id)}
                >
                  <Text style={styles.acceptBtnText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.rejectBtn]} 
                  onPress={() => handleRejectBooking(booking.id)}
                >
                  <Text style={styles.rejectBtnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      <TouchableOpacity 
        style={styles.card}
        onPress={() => navigation.navigate('ProviderServices')}
      >
        <Text style={styles.cardTitle}>Manage Services</Text>
        <Text style={styles.cardDescription}>Add, edit, or remove the services you offer.</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.card}
        onPress={() => navigation.navigate('Notifications')}
      >
        <Text style={styles.cardTitle}>Notifications</Text>
        <Text style={styles.cardDescription}>View updates on bookings and payments.</Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Active Services Offered</Text>
        {services.length === 0 ? (
          <Text style={styles.emptyText}>You haven't listed any services yet.</Text>
        ) : (
          services.map(service => (
            <View key={service.id} style={styles.serviceItem}>
              <View>
                <Text style={styles.serviceName}>{service.name}</Text>
                <Text style={styles.serviceDuration}>{service.duration} mins</Text>
              </View>
              <Text style={styles.servicePrice}>${service.price}</Text>
            </View>
          ))
        )}
      </View>

      <View style={{ marginTop: 12 }}>
        <ThemeModeSelector />
      </View>

      <TouchableOpacity style={[styles.logoutButton, { borderColor: colors.danger, backgroundColor: colors.dangerSoft }]} onPress={logout}>
        <Text style={[styles.logoutText, { color: colors.danger }]}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18, backgroundColor: '#F6F3EC' },
  headerCard: {
    backgroundColor: '#141416',
    borderRadius: 24,
    padding: 22,
    marginBottom: 18,
    shadowColor: '#141416',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 5,
  },
  headerBadge: { color: '#FF8A6B', fontSize: 10, fontWeight: '800', letterSpacing: 1.1, marginBottom: 6 },
  welcomeText: { fontSize: 24, fontWeight: '800', color: '#FAF8F4', marginBottom: 4 },
  emailText: { fontSize: 13, color: '#A19E95', marginBottom: 16 },
  dispatchHeroBtn: {
    backgroundColor: '#E14D2A',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  dispatchHeroBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  statsContainer: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  statBox: { flex: 1, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', elevation: 2, shadowColor: '#0F172A', shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 8 },
  statValue: { fontSize: 24, fontWeight: '800', color: '#0F172A', marginBottom: 2 },
  statLabel: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  card: { backgroundColor: '#FFFFFF', padding: 18, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0', elevation: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  cardDescription: { fontSize: 13, color: '#64748B', lineHeight: 18 },
  logoutButton: { marginTop: 18, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', padding: 14, borderRadius: 12, alignItems: 'center' },
  logoutText: { color: '#DC2626', fontWeight: '700', fontSize: 14 },
  section: { marginTop: 24, backgroundColor: '#fff', padding: 20, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', elevation: 1 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginBottom: 16 },
  emptyText: { fontSize: 14, color: '#6b7280', fontStyle: 'italic' },
  serviceItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  serviceName: { fontSize: 16, fontWeight: '600', color: '#111827' },
  serviceDuration: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  servicePrice: { fontSize: 16, fontWeight: 'bold', color: '#10b981' },
  bookingItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  bookingDetails: { marginBottom: 12 },
  bookingService: { fontSize: 16, fontWeight: '600', color: '#111827' },
  bookingTime: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  bookingCustomer: { fontSize: 14, color: '#4b5563', marginTop: 4 },
  actionContainer: { flexDirection: 'row', gap: 12 },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  acceptBtn: { backgroundColor: '#10b981' },
  acceptBtnText: { color: '#fff', fontWeight: 'bold' },
  rejectBtn: { backgroundColor: '#ef4444' },
  rejectBtnText: { color: '#fff', fontWeight: 'bold' },
});
