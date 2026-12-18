import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { categoryService } from '../../services/api/categoryService';
import { useAppTheme } from '../../stores/themeStore';
import { resolveCategoryVisual } from '../../theme/visuals';
import { Category } from '../../types';

export const CategoryListScreen = () => {
  const navigation = useNavigation<any>();
  const { colors } = useAppTheme('customer');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await categoryService.getAllCategories();
      setCategories(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  if (loading) return <View style={[styles.center, { backgroundColor: colors.background }]}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (error) return <View style={[styles.center, { backgroundColor: colors.background }]}><Text style={[styles.error, { color: colors.danger }]}>{error}</Text><TouchableOpacity onPress={fetchCategories}><Text style={[styles.retry, { color: colors.primary }]}>Retry</Text></TouchableOpacity></View>;
  if (categories.length === 0) return <View style={[styles.center, { backgroundColor: colors.background }]}><Text style={{ color: colors.textMuted }}>No categories available</Text></View>;

  return (
    <FlatList
      data={categories}
      keyExtractor={(item) => item.id}
      onRefresh={fetchCategories}
      refreshing={loading}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => navigation.navigate('ServiceList', { categoryId: item.id })}
        >
          <View style={styles.mediaBox}>
            <Image source={resolveCategoryVisual(item.name)} style={styles.mediaImg} resizeMode="cover" />
            <View style={styles.mediaScrim} />
            <View style={[styles.countPill, { backgroundColor: 'rgba(20, 24, 25, 0.78)' }]}>
              <Text style={styles.serviceCount}>{item._count?.services || 0} Services</Text>
            </View>
          </View>
          <View style={styles.cardBody}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{item.name}</Text>
            {item.description ? <Text style={[styles.cardDescription, { color: colors.textMuted }]}>{item.description}</Text> : null}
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
  mediaBox: { height: 118, width: '100%', position: 'relative' },
  mediaImg: { width: '100%', height: '100%' },
  mediaScrim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(20, 24, 25, 0.25)' },
  countPill: { position: 'absolute', bottom: 10, right: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  cardBody: { padding: 16 },
  cardTitle: { fontSize: 17, fontWeight: '800', marginBottom: 4 },
  cardDescription: { fontSize: 13, lineHeight: 18 },
  serviceCount: { fontSize: 11, fontWeight: '700', color: '#F1F0EA' },
});
