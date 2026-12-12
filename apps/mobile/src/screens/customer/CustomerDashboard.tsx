import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../../stores/authStore';
import { CustomerStackParamList } from '../../navigation/types';
import { colors } from '../../theme';

type Props = {
  navigation: NativeStackNavigationProp<CustomerStackParamList, 'CustomerDashboard'>;
};

export const CustomerDashboard = ({ navigation }: Props) => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  const firstName = user?.customerProfile?.firstName || user?.email?.split('@')?.[0] || 'Customer';

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.heroCard}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>LIVE DISPATCH ACTIVE</Text>
        </View>
        <Text style={styles.heroTitle}>Welcome, {firstName}</Text>
        <Text style={styles.heroSubtitle}>
          Book verified specialists immediately on the live 1 → 40 km dispatch radar or schedule a calendar slot.
        </Text>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.heroPrimaryBtn}
          onPress={() => navigation.navigate('CustomerInstantBooking')}
        >
          <Text style={styles.heroPrimaryBtnText}>⚡ Book Instantly Now</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionLabel}>MARKETPLACE WORKFLOWS</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.card}
        onPress={() => navigation.navigate('CategoryList')}
      >
        <View style={styles.iconBox}>
          <Text style={styles.iconText}>🛠️</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>Schedule a Service</Text>
          <Text style={styles.cardDescription}>Browse 17+ categories & reserve a preferred time window.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.card}
        onPress={() => navigation.navigate('CustomerBookings')}
      >
        <View style={styles.iconBox}>
          <Text style={styles.iconText}>📅</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>My Bookings</Text>
          <Text style={styles.cardDescription}>Track active reservations, arrivals, and payment receipts.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.card}
        onPress={() => navigation.navigate('Notifications')}
      >
        <View style={styles.iconBox}>
          <Text style={styles.iconText}>🔔</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>Notifications</Text>
          <Text style={styles.cardDescription}>Real-time updates on bookings, arrivals, and offers.</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18, backgroundColor: colors.background },
  heroCard: {
    backgroundColor: '#141416',
    borderRadius: 24,
    padding: 22,
    marginBottom: 22,
    shadowColor: '#141416',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 6,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(225, 77, 42, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(225, 77, 42, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 12,
  },
  heroBadgeText: { color: '#FF8A6B', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#FAF8F4', fontSize: 24, fontWeight: '800', marginBottom: 6 },
  heroSubtitle: { color: '#A19E95', fontSize: 13, lineHeight: 19, marginBottom: 18 },
  heroPrimaryBtn: {
    backgroundColor: '#E14D2A',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  heroPrimaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textMuted,
    marginBottom: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconText: { fontSize: 20 },
  cardBody: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 2 },
  cardDescription: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  logoutButton: {
    marginTop: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
  },
  logoutText: { color: '#DC2626', fontSize: 14, fontWeight: '700' },
});
