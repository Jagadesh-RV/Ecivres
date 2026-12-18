import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppTheme } from '../../stores/themeStore';
import { ThemeAppearance } from '../../theme/tokens';
import { spacing, typography } from '../../theme';

const MODES: Array<{ id: ThemeAppearance; label: string }> = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

export const ThemeModeSelector: React.FC = () => {
  const { appearance, resolvedAppearance, roleLabel, colors, setAppearance } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Appearance &amp; Theme</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {roleLabel} · {resolvedAppearance === 'dark' ? 'Dark Ink' : 'Light Porcelain'}
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: colors.primarySoft, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.badgeText, { color: colors.primary }]}>
            {appearance.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.row}>
        {MODES.map((m) => {
          const active = appearance === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              activeOpacity={0.8}
              onPress={() => setAppearance(m.id)}
              style={[
                styles.option,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceSecondary,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  { color: active ? colors.onPrimary : colors.text },
                ]}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.md,
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.xs,
    marginTop: 2,
  },
  badge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
