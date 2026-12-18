import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { ScreenContainer, Card } from '../../components/ui';
import { typography, spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';
import { resolveCategoryVisual } from '../../theme/visuals';
import client from '../../services/api/client';

export const CustomerFavoritesScreen = ({ navigation }: any) => {
  const { colors } = useAppTheme('customer');
  const [favorites, setFavorites] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchFavorites = async () => {
    try {
      const res = await client.get('/services');
      setFavorites(res.data?.slice(0, 6) || []);
    } catch (err) {
      console.error('Failed to load mobile favorites', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFavorites();
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Saved Favorites</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Bookmarked specialists & services for fast re-booking
        </Text>
      </View>

      <FlatList
        data={favorites}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            No saved favorite services yet.
          </Text>
        }
        renderItem={({ item }) => (
          <Card variant="outlined" style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <View style={styles.thumbWrap}>
              <Image
                source={resolveCategoryVisual(item.category?.name || item.name)}
                style={styles.thumbImg}
                resizeMode="cover"
              />
            </View>
            <View style={styles.cardInner}>
              <View style={styles.row}>
                <Text
                  style={[
                    styles.providerName,
                    { color: colors.primary, backgroundColor: colors.primarySoft },
                  ]}
                >
                  {item.provider?.businessName || 'Verified Provider'}
                </Text>
                <Text style={[styles.savedTag, { color: colors.primary }]}>Saved</Text>
              </View>
              <Text style={[styles.serviceName, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.description, { color: colors.textMuted }]} numberOfLines={2}>
                {item.description}
              </Text>
              <View style={[styles.footer, { borderTopColor: colors.divider }]}>
                <Text style={[styles.price, { color: colors.text }]}>
                  ${item.price?.toFixed(2)}
                </Text>
                <TouchableOpacity
                  style={[styles.bookButton, { backgroundColor: colors.primary }]}
                  onPress={() =>
                    navigation?.navigate
                      ? navigation.navigate('ServiceDetails', { serviceId: item.id })
                      : Alert.alert('Booking', `Direct booking for ${item.name} initiated!`)
                  }
                >
                  <Text style={[styles.bookButtonText, { color: colors.onPrimary }]}>
                    Schedule Now
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
  },
  header: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xxl,
  },
  subtitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    marginTop: 2,
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  card: {
    padding: 0,
    overflow: 'hidden',
  },
  thumbWrap: {
    height: 100,
    width: '100%',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  cardInner: {
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  providerName: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  savedTag: {
    fontSize: 11,
    fontWeight: '700',
  },
  serviceName: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.md,
    marginTop: spacing.xs,
  },
  description: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
    marginVertical: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  price: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.md,
  },
  bookButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 999,
  },
  bookButtonText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xs,
  },
});
