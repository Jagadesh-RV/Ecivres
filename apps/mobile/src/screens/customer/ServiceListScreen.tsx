import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { serviceService } from '../../services/api/serviceService';
import { useAppTheme } from '../../stores/themeStore';
import { resolveCategoryVisual } from '../../theme/visuals';
import { Service } from '../../types';

export const ServiceListScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { colors } = useAppTheme('customer');
  const { categoryId } = route.params || {};

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await serviceService.getAllServices({ categoryId });
      setServices(data);
    } catch (err: any) {
      setError(err.message || 'Unable to load services');
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  if (loading) return <View style={[styles.center, { backgroundColor: colors.background }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (error) return <View style={[styles.center, { backgroundColor: colors.background }]}><Text style={[styles.error, { color: colors.danger }]}>{error}</Text><TouchableOpacity onPress={fetchServices}><Text style={[styles.retry, { color: colors.primary }]}>Retry</Text></TouchableOpacity></View>;
  if (services.length === 0) return <View style={[styles.center, { backgroundColor: colors.background }]}><Text style={{ color: colors.textMuted }}>No services found in this category.</Text></View>;

  return (
    <FlatList
      data={services}
      keyExtractor={(item) => item.id}
      onRefresh={fetchServices}
      refreshing={loading}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.navigate('ServiceDetails', { serviceId: item.id })}
        >
          <View style={styles.mediaBox}>
            <Image
              source={resolveCategoryVisual(item.category?.name || item.name)}
              style={styles.mediaImg}
              resizeMode="cover"
            />
            <View style={styles.mediaScrim} />
            <View style={styles.providerPill}>
              <Text style={styles.providerPillText}>{item.provider?.businessName || 'Verified Provider'}</Text>
            </View>
          </View>
          <View style={styles.cardBody}>
            <Text style={[styles.serviceName, { color: colors.text }]}>{item.name}</Text>
            {item.description ? <Text style={[styles.serviceDescription, { color: colors.textMuted }]} numberOfLines={2}>{item.description}</Text> : null}
            <View style={[styles.row, { borderTopColor: colors.divider }]}>
              <Text style={[styles.price, { color: colors.primary }]}>${item.price.toFixed(2)}</Text>
              <Text style={[styles.duration, { color: colors.textMuted }]}>{item.duration} mins</Text>
            </View>
          </View>
        </TouchableOpacity>
      )}
    />
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  error: { marginBottom: 10, fontWeight: '600' },
  retry: { fontWeight: '700' },
  list: { padding: 16 },
  card: { marginBottom: 14, borderRadius: 16, borderWidth: 1, overflow: 'hidden', elevation: 2, shadowColor: '#252B2C', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  mediaBox: { height: 112, width: '100%', position: 'relative' },
  mediaImg: { width: '100%', height: '100%' },
  mediaScrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20, 24, 25, 0.30)' },
  providerPill: { position: 'absolute', bottom: 10, left: 12, backgroundColor: 'rgba(20, 24, 25, 0.78)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  providerPillText: { color: '#F1F0EA', fontSize: 11, fontWeight: '700' },
  cardBody: { padding: 16 },
  serviceName: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
  serviceDescription: { fontSize: 13, lineHeight: 18, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1 },
  price: { fontSize: 17, fontWeight: '800' },
  duration: { fontSize: 13, fontWeight: '600' },
});
