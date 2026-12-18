import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../stores/authStore';
import { CustomerStackParamList } from '../../navigation/types';
import { useAppTheme } from '../../stores/themeStore';
import { ThemeModeSelector } from '../../components/ui';
import { EcivreSEmblemSvg } from '../../components/brand/EcivreSLogo';

type Props = {
  navigation: NativeStackNavigationProp<CustomerStackParamList, 'CustomerDashboard'>;
};

export const CustomerDashboard = ({ navigation }: Props) => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const { colors } = useAppTheme('customer');

  const firstName = user?.customerProfile?.firstName || user?.email?.split('@')?.[0] || 'Customer';

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.heroCard, { backgroundColor: '#252B2C' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <View style={[styles.heroBadge, { marginBottom: 0, backgroundColor: 'rgba(82, 124, 122, 0.25)', borderColor: 'rgba(143, 186, 180, 0.45)' }]}>
            <Text style={[styles.heroBadgeText, { color: '#8FBAB4' }]}>CUSTOMER · MINERAL TEAL</Text>
          </View>
          <EcivreSEmblemSvg size={32} tone="dark" />
        </View>
        <Text style={styles.heroTitle}>Welcome, {firstName}</Text>
        <Text style={styles.heroSubtitle}>
          Book verified specialists immediately on the live 1 → 40 km dispatch radar or schedule a calendar slot.
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.heroPrimaryBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('CustomerInstantBooking')}
        >
          <Text style={[styles.heroPrimaryBtnText, { color: colors.onPrimary }]}>Book Instantly Now</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>MARKETPLACE WORKFLOWS</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => navigation.navigate('CategoryList')}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
          <Text style={styles.iconText}>🛠️</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Schedule a Service</Text>
          <Text style={[styles.cardDescription, { color: colors.textMuted }]}>Browse 17+ categories &amp; reserve a preferred time window.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => navigation.navigate('CustomerBookings')}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
          <Text style={styles.iconText}>📅</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>My Bookings</Text>
          <Text style={[styles.cardDescription, { color: colors.textMuted }]}>Track active reservations, arrivals, and payment receipts.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => navigation.navigate('Notifications')}
      >
        <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
          <Text style={styles.iconText}>🔔</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Notifications</Text>
          <Text style={[styles.cardDescription, { color: colors.textMuted }]}>Real-time updates on bookings, arrivals, and offers.</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.themeBlock}>
        <ThemeModeSelector />
      </View>

      <TouchableOpacity
        style={[styles.logoutButton, { borderColor: colors.danger, backgroundColor: colors.dangerSoft }]}
        onPress={logout}
      >
        <Text style={[styles.logoutText, { color: colors.danger }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18 },
  heroCard: {
    backgroundColor: '#252B2C',
    borderRadius: 24,
    padding: 22,
    marginBottom: 22,
    shadowColor: '#252B2C',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  heroBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#F8F7F4', fontSize: 24, fontWeight: '800', marginBottom: 6 },
  heroSubtitle: { color: '#C7C9C4', fontSize: 13, lineHeight: 19, marginBottom: 18 },
  heroPrimaryBtn: {
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  heroPrimaryBtnText: { fontSize: 15, fontWeight: '800' },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#252B2C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  themeBlock: { marginTop: 4, marginBottom: 8 },
  iconText: { fontSize: 20 },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  cardDescription: { fontSize: 12, lineHeight: 17 },
  logoutButton: {
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  logoutText: { fontSize: 14, fontWeight: '700' },
});
