import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { typography, spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';

export interface BadgeProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  style,
}) => {
  const { colors } = useAppTheme();

  const getVariantStyles = (): { bg: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case 'success':
        return { bg: { backgroundColor: colors.successSoft }, text: { color: colors.success } };
      case 'warning':
        return { bg: { backgroundColor: colors.warningSoft }, text: { color: colors.warning } };
      case 'danger':
        return { bg: { backgroundColor: colors.dangerSoft }, text: { color: colors.danger } };
      case 'info':
        return { bg: { backgroundColor: colors.infoSoft }, text: { color: colors.info } };
      case 'secondary':
        return { bg: { backgroundColor: colors.surfaceSecondary }, text: { color: colors.textSecondary } };
      case 'primary':
      default:
        return { bg: { backgroundColor: colors.primarySoft }, text: { color: colors.primary } };
    }
  };

  const { bg, text } = getVariantStyles();

  return (
    <View
      style={[
        styles.container,
        size === 'sm' ? styles.containerSm : styles.containerMd,
        bg,
        style,
      ]}
    >
      <Text style={[styles.text, size === 'sm' ? styles.textSm : styles.textMd, text]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
  },
  containerSm: {
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  containerMd: {
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  text: {
    fontFamily: typography.fontFamily.semibold,
    fontWeight: '600',
  },
  textSm: {
    fontSize: typography.fontSize.xs,
  },
  textMd: {
    fontSize: typography.fontSize.sm,
  },
});
