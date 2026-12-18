import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../stores/authStore';
import { reviewService } from '../../services/api/reviewService';
import { serviceService } from '../../services/api/serviceService';
import { bookingService } from '../../services/api/bookingService';
import { useAppTheme } from '../../stores/themeStore';
import { ThemeModeSelector } from '../../components/ui';
import { EcivreSEmblemSvg } from '../../components/brand/EcivreSLogo';
import { HERO_VISUALS } from '../../theme/visuals';

const PARTNER_WORKFLOWS = [
  { route: 'ProviderBookings', icon: '📋', title: 'Client Bookings', desc: 'Confirm requests, update status, and complete jobs.' },
  { route: 'ProviderServices', icon: '🛠️', title: 'My Services', desc: 'Add, edit, or toggle services you offer.' },
  { route: 'ProviderServiceForm', icon: '➕', title: 'Add New Service', desc: 'Create listing or introduce a new category via Others.' },
  { route: 'ProviderAvailability', icon: '🕒', title: 'Operating Hours', desc: 'Configure weekly schedule for instant & scheduled requests.' },
  { route: 'ProviderEarnings', icon: '💰', title: 'Revenue & Earnings', desc: 'Track completed settlements, commission & ledger.' },
  { route: 'ProviderPayouts', icon: '🏦', title: 'Payouts', desc: 'Manage Stripe Connect & payout disbursement details.' },
  { route: 'Notifications', icon: '🔔', title: 'Notifications', desc: 'Real-time alerts for instant dispatch & bookings.' },
  { route: 'EditProfile', icon: '👤', title: 'Partner Profile', desc: 'Update contact details and partner identity.' },
];

export const ProviderDashboard = () => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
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
          const [servicesData, bookingsData] = await Promise.all([
            serviceService.getAllServices({ providerId: user.providerProfile.id }),
            bookingService.getProviderBookings(),
          ]);
          setServices(servicesData);
          setBookings(bookingsData);
        }
      }
    } catch {
      // ignore offline dashboard fetch noise
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptBooking = async (id: string) => {
    try {
      setLoading(true);
      await bookingService.updateBookingStatus(id, 'CONFIRMED');
      await fetchData();
    } finally {
      setLoading(false);
    }
  };

  const handleRejectBooking = async (id: string) => {
    try {
      setLoading(true);
      await bookingService.updateBookingStatus(id, 'CANCELLED');
      await fetchData();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const pendingBookings = bookings.filter((b) => b.status === 'PENDING');

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerCard, { backgroundColor: '#252B2C', overflow: 'hidden' }]}>
        <Image source={HERO_VISUALS.provider} style={styles.heroBackdrop} resizeMode="cover" />
        <View style={styles.heroBackdropScrim} />
        <View style={styles.headerTopRow}>
          <Text style={[styles.headerBadge, { color: '#A2BD98' }]}>PROVIDER · SAGE &amp; MOSS</Text>
          <EcivreSEmblemSvg size={32} tone="dark" />
        </View>
        <Text style={styles.welcomeText}>
          {user?.providerProfile?.businessName || 'Welcome back!'}
        </Text>
        <Text style={styles.emailText}>{user?.email}</Text>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.dispatchHeroBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('ProviderInstantDispatch')}
        >
          <Text style={[styles.dispatchHeroBtnText, { color: colors.onPrimary }]}>
            Open Instant Dispatch Console
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.text }]}>
              {stats.averageRating.toFixed(1)}
            </Text>
          )}
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Avg Rating</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.text }]}>{stats.totalReviews}</Text>
          )}
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Reviews</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={[styles.statValue, { color: colors.primary }]}>{pendingBookings.length}</Text>
          )}
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Pending</Text>
        </View>
      </View>

      <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>PARTNER WORKSPACE</Text>

      {PARTNER_WORKFLOWS.map((item) => (
        <TouchableOpacity
          key={item.route}
          activeOpacity={0.8}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.navigate(item.route)}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
            <Text style={styles.iconText}>{item.icon}</Text>
          </View>
          <View style={styles.cardBody}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{item.title}</Text>
            <Text style={[styles.cardDescription, { color: colors.textMuted }]}>{item.desc}</Text>
          </View>
        </TouchableOpacity>
      ))}

      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Pending Booking Requests</Text>
        {pendingBookings.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No pending requests at the moment.
          </Text>
        ) : (
          pendingBookings.map((booking) => (
            <View key={booking.id} style={[styles.bookingItem, { borderBottomColor: colors.divider }]}>
              <View style={styles.bookingDetails}>
                <Text style={[styles.bookingService, { color: colors.text }]}>
                  {booking.service?.name}
                </Text>
                <Text style={[styles.bookingTime, { color: colors.textMuted }]}>
                  {new Date(booking.scheduledAt).toLocaleString()}
                </Text>
                <Text style={[styles.bookingCustomer, { color: colors.textSecondary }]}>
                  Customer: {booking.customer?.email}
                </Text>
                {booking.problemDescription ? (
                  <Text style={[styles.bookingTime, { color: colors.textSecondary }]}>
                    Problem: {booking.problemDescription}
                  </Text>
                ) : null}
                {booking.serviceAddress ? (
                  <Text style={[styles.bookingTime, { color: colors.textMuted }]}>
                    Location: {booking.serviceAddress}
                    {booking.landmark ? ` • ${booking.landmark}` : ''}
                  </Text>
                ) : null}
              </View>
              <View style={styles.actionContainer}>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.success }]}
                  onPress={() => handleAcceptBooking(booking.id)}
                >
                  <Text style={styles.actionBtnText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: colors.danger }]}
                  onPress={() => handleRejectBooking(booking.id)}
                >
                  <Text style={styles.actionBtnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Active Services Offered</Text>
        {services.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            You haven't listed any services yet.
          </Text>
        ) : (
          services.map((service) => (
            <View key={service.id} style={[styles.serviceItem, { borderBottomColor: colors.divider }]}>
              <View>
                <Text style={[styles.serviceName, { color: colors.text }]}>{service.name}</Text>
                <Text style={[styles.serviceDuration, { color: colors.textMuted }]}>
                  {service.duration} mins
                </Text>
              </View>
              <Text style={[styles.servicePrice, { color: colors.primary }]}>${service.price}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.themeBlock}>
        <ThemeModeSelector />
      </View>

      <TouchableOpacity
        style={[styles.logoutButton, { borderColor: colors.danger, backgroundColor: colors.dangerSoft }]}
        onPress={logout}
      >
        <Text style={[styles.logoutText, { color: colors.danger }]}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18 },
  headerCard: {
    borderRadius: 24,
    padding: 22,
    marginBottom: 16,
    shadowColor: '#252B2C',
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 5,
  },
  heroBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.24 },
  heroBackdropScrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20, 24, 25, 0.55)' },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerBadge: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  welcomeText: { fontSize: 22, fontWeight: '800', color: '#F8F7F4', marginBottom: 4 },
  emailText: { fontSize: 13, color: '#C7C9C4', marginBottom: 16 },
  dispatchHeroBtn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  dispatchHeroBtnText: { fontSize: 14, fontWeight: '800' },
  statsContainer: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  statBox: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  statLabel: { fontSize: 11, fontWeight: '600' },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconText: { fontSize: 18 },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  cardDescription: { fontSize: 12, lineHeight: 17 },
  section: { marginTop: 14, padding: 18, borderRadius: 16, borderWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  emptyText: { fontSize: 13, fontStyle: 'italic' },
  serviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  serviceName: { fontSize: 15, fontWeight: '600' },
  serviceDuration: { fontSize: 12, marginTop: 2 },
  servicePrice: { fontSize: 15, fontWeight: '800' },
  bookingItem: { paddingVertical: 14, borderBottomWidth: 1 },
  bookingDetails: { marginBottom: 10 },
  bookingService: { fontSize: 15, fontWeight: '700' },
  bookingTime: { fontSize: 12, marginTop: 2 },
  bookingCustomer: { fontSize: 13, marginTop: 4 },
  actionContainer: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  actionBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  themeBlock: { marginTop: 16, marginBottom: 8 },
  logoutButton: {
    marginTop: 8,
    borderWidth: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutText: { fontWeight: '700', fontSize: 14 },
});
