import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { serviceService } from '../../services/api/serviceService';
import { categoryService } from '../../services/api/categoryService';
import { useAppTheme } from '../../stores/themeStore';

const OTHER_CATEGORY_VALUE = '__other__';

export const ProviderServiceFormScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { serviceId } = route.params || {};
  const { colors } = useAppTheme('provider');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [customCategoryName, setCustomCategoryName] = useState('');

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const cats = await categoryService.getAllCategories();
        const normalized = Array.isArray(cats) ? cats : [];
        setCategories(normalized);
        if (normalized.length > 0) setCategoryId(normalized[0].id);

        if (serviceId) {
          const svc = await serviceService.getServiceById(serviceId);
          setName(svc.name);
          setDescription(svc.description || '');
          setPrice(svc.price.toString());
          setDuration(svc.duration.toString());
          setCategoryId(svc.categoryId);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [serviceId]);

  const handleSave = async () => {
    const isOther = categoryId === OTHER_CATEGORY_VALUE;
    if (!name.trim() || !price || !duration || !categoryId) {
      setError('Please fill in all required fields.');
      return;
    }
    if (isOther && customCategoryName.trim().length < 2) {
      setError('Please enter a new category name (at least 2 characters).');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const data: any = {
        name: name.trim(),
        description,
        price: parseFloat(price),
        duration: parseInt(duration, 10),
        ...(isOther
          ? { customCategoryName: customCategoryName.trim() }
          : { categoryId }),
      };

      if (serviceId) {
        await serviceService.updateService(serviceId, data);
      } else {
        await serviceService.createService(data);
      }

      navigation.goBack();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        {serviceId ? 'Edit Service' : 'Create New Service'}
      </Text>

      {error && (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
          <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text>
        </View>
      )}

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Service Name *</Text>
        <TextInput
          style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
          value={name}
          onChangeText={setName}
          placeholder="e.g., Deep House Cleaning"
          placeholderTextColor={colors.textMuted}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Category *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryChips}>
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.chip,
                  { backgroundColor: active ? colors.primary : colors.surfaceSecondary, borderColor: active ? colors.primary : colors.border },
                ]}
                onPress={() => setCategoryId(cat.id)}
              >
                <Text style={[styles.chipText, { color: active ? colors.onPrimary : colors.text }]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={[
              styles.chip,
              {
                backgroundColor: categoryId === OTHER_CATEGORY_VALUE ? colors.primary : colors.surfaceSecondary,
                borderColor: categoryId === OTHER_CATEGORY_VALUE ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setCategoryId(OTHER_CATEGORY_VALUE)}
          >
            <Text style={[styles.chipText, { color: categoryId === OTHER_CATEGORY_VALUE ? colors.onPrimary : colors.text }]}>
              + Others (Custom)
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {categoryId === OTHER_CATEGORY_VALUE && (
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>New Category Name *</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
            value={customCategoryName}
            onChangeText={setCustomCategoryName}
            placeholder="e.g., Solar Panel Maintenance"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 4 }}>
            Saved to the marketplace catalog for all future listings &amp; instant dispatch.
          </Text>
        </View>
      )}

      <View style={styles.row}>
        <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Price ($) *</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
          />
        </View>

        <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Duration (mins) *</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
            value={duration}
            onChangeText={setDuration}
            keyboardType="numeric"
            placeholder="60"
            placeholderTextColor={colors.textMuted}
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea, { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text }]}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          placeholder="Describe what is included in this service..."
          placeholderTextColor={colors.textMuted}
        />
      </View>

      <TouchableOpacity
        style={[styles.saveButton, { backgroundColor: colors.primary }]}
        onPress={handleSave}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text style={[styles.saveButtonText, { color: colors.onPrimary }]}>Save Service</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 18 },
  errorBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 16 },
  formGroup: { marginBottom: 16 },
  row: { flexDirection: 'row' },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15 },
  textArea: { height: 100, textAlignVertical: 'top' },
  categoryChips: { flexDirection: 'row', paddingVertical: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  chipText: { fontWeight: '700', fontSize: 13 },
  saveButton: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 40,
  },
  saveButtonText: { fontSize: 15, fontWeight: '800' },
});
