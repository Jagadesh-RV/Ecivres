import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Button, ScreenContainer, ThemeModeSelector } from '../../components/ui';
import { EcivreSLogo } from '../../components/brand/EcivreSLogo';
import { useAppTheme } from '../../stores/themeStore';
import { HERO_VISUALS, resolveCategoryVisual } from '../../theme/visuals';
import { spacing } from '../../theme';

const PORTALS = [
  {
    key: 'CUSTOMER' as const,
    title: 'Customer Portal',
    subtitle: 'Instant 1 → 40 km dispatch & scheduled bookings',
    accent: '#527C7A',
    badge: 'Mineral Teal',
  },
  {
    key: 'PROVIDER' as const,
    title: 'Provider Partner',
    subtitle: 'Accept urgent waves, manage catalog & payouts',
    accent: '#647D63',
    badge: 'Sage & Moss',
  },
  {
    key: 'ADMIN' as const,
    title: 'Admin Operations',
    subtitle: 'Platform governance, verification & dispatch',
    accent: '#606B8C',
    badge: 'Slate Indigo',
  },
];

const POPULAR_VERTICALS = [
  'Electrical',
  'Plumbing',
  'Home Cleaning',
  'Moving & Packers',
  'HVAC',
  'IT Support',
  'Painting',
  'Auto Care',
];

export const WelcomeScreen = () => {
  const navigation = useNavigation<any>();
  const { colors, brand } = useAppTheme('brand');

  return (
    <ScreenContainer padding={false}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { backgroundColor: colors.background }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View style={styles.heroHeader}>
          <EcivreSLogo variant="full" size={76} subtitle="DISCOVER · CONNECT · TRADE" />

          <View style={[styles.radarPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.pulseDot, { backgroundColor: brand.antiqueBrass }]} />
            <Text style={[styles.radarPillText, { color: colors.text }]}>
              PORCELAIN &amp; INK · 1 KM → 40 KM DISPATCH
            </Text>
          </View>

          <Text style={[styles.heroHeadline, { color: colors.text }]}>
            Verified Specialists{' '}
            <Text style={{ color: brand.antiqueBrass }}>Dispatched Calmly</Text>
            , Or Right On Schedule.
          </Text>
          <Text style={[styles.heroDesc, { color: colors.textMuted }]}>
            Services. Opportunities. Everything in one architectural platform for Customers, Providers, and Operations.
          </Text>
        </View>

        {/* Metrics Strip matching Web Hero */}
        <View style={[styles.statsRow, { borderColor: colors.border }]}>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: colors.text }]}>17+</Text>
            <Text style={[styles.statLab, { color: colors.textMuted }]}>VERTICALS</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: colors.text }]}>1–40 km</Text>
            <Text style={[styles.statLab, { color: colors.textMuted }]}>RADIUS</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={[styles.statVal, { color: colors.text }]}>Zero Fee</Text>
            <Text style={[styles.statLab, { color: colors.textMuted }]}>PRE-ACCEPT</Text>
          </View>
        </View>

        {/* Ink Telemetry Showcase Card */}
        <View style={[styles.inkCard, { overflow: 'hidden' }]}>
          <Image source={HERO_VISUALS.location} style={styles.inkBackdrop} resizeMode="cover" />
          <View style={styles.inkBackdropScrim} />
          <View style={styles.inkTopRow}>
            <Text style={styles.inkLabel}>LIVE DISPATCH RADAR</Text>
            <Text style={styles.inkChip}>1km → 40km</Text>
          </View>
          <Text style={styles.inkTitle}>Controlled Simultaneous Matching</Text>
          <Text style={styles.inkSub}>
            Real-time geolocation radius ladder paired with scheduled calendar booking &amp; post-service cash/online settlement.
          </Text>
        </View>

        {/* Popular Categories Strip */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>POPULAR SERVICE VERTICALS</Text>
        <View style={styles.chipsWrap}>
          {POPULAR_VERTICALS.map((item) => (
            <View
              key={item}
              style={[styles.chipVisualCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Image source={resolveCategoryVisual(item)} style={styles.chipVisualImg} resizeMode="cover" />
              <Text style={[styles.chipText, { color: colors.text }]}>{item}</Text>
            </View>
          ))}
        </View>

        {/* Portal Entry Cards matching Web Portals */}
        <Text style={[styles.sectionHeading, { color: colors.textMuted }]}>SELECT YOUR WORKSPACE PORTAL</Text>
        <View style={styles.portalList}>
          {PORTALS.map((portal) => (
            <TouchableOpacity
              key={portal.key}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Login', { portal: portal.key })}
              style={[styles.portalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={[styles.portalDot, { backgroundColor: portal.accent }]} />
              <View style={styles.portalBody}>
                <View style={styles.portalTitleRow}>
                  <Text style={[styles.portalTitle, { color: colors.text }]}>{portal.title}</Text>
                  <Text style={[styles.portalBadge, { color: portal.accent }]}>{portal.badge}</Text>
                </View>
                <Text style={[styles.portalSub, { color: colors.textMuted }]}>{portal.subtitle}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Primary Auth Actions */}
        <View style={styles.actions}>
          <Button
            title="Log In"
            onPress={() => navigation.navigate('Login', { portal: 'CUSTOMER' })}
            style={styles.button}
          />
          <Button
            title="Create an Account"
            variant="outline"
            onPress={() => navigation.navigate('Register')}
            style={styles.button}
          />
        </View>

        <ThemeModeSelector />
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  heroHeader: {
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  radarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  radarPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  heroHeadline: {
    fontSize: 25,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  heroDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLab: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 2,
  },
  inkCard: {
    backgroundColor: '#1C2223',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#2B3435',
    marginBottom: spacing.lg,
  },
  inkBackdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.45 },
  inkBackdropScrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20, 24, 25, 0.58)' },
  chipVisualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipVisualImg: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  inkTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  inkLabel: {
    color: '#C7A77B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  inkChip: {
    color: '#EAE4D9',
    backgroundColor: '#252D2E',
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  inkTitle: {
    color: '#F1F0EA',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  inkSub: {
    color: '#949B98',
    fontSize: 12,
    lineHeight: 17,
  },
  sectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 10,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.lg,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  portalList: {
    gap: 10,
    marginBottom: spacing.lg,
  },
  portalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  portalDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  portalBody: {
    flex: 1,
  },
  portalTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  portalTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  portalBadge: {
    fontSize: 10,
    fontWeight: '800',
  },
  portalSub: {
    fontSize: 11,
    marginTop: 2,
  },
  actions: {
    marginBottom: spacing.md,
  },
  button: {
    marginBottom: spacing.sm,
  },
});
