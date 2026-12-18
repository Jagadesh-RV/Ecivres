import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { ScreenContainer, Card, ThemeModeSelector } from '../../components/ui';
import { typography, spacing } from '../../theme';
import { useAppTheme } from '../../stores/themeStore';
import { useAuthStore } from '../../stores/authStore';
import client from '../../services/api/client';

export const CustomerSettingsScreen = ({ navigation }: any) => {
  const { colors } = useAppTheme('customer');
  const { user, logout, fetchCurrentUser } = useAuthStore();
  const [firstName, setFirstName] = useState(user?.customerProfile?.firstName || '');
  const [lastName, setLastName] = useState(user?.customerProfile?.lastName || '');
  const [phone, setPhone] = useState(user?.customerProfile?.phone || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateProfile = async () => {
    try {
      setIsUpdating(true);
      await client.patch('/users/profiles/customer', { firstName, lastName, phone });
      await fetchCurrentUser();
      Alert.alert('Success', 'Profile details updated successfully!');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Error', 'Please enter both current and new password');
      return;
    }
    try {
      setIsUpdating(true);
      await client.post('/users/change-password', { currentPassword, newPassword });
      Alert.alert('Success', 'Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to change password');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Account &amp; Settings</Text>
          <Text style={[styles.email, { color: colors.textMuted }]}>{user?.email}</Text>
        </View>

        <ThemeModeSelector />

        {/* Profile Card */}
        <Card variant="outlined" style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Personal Profile</Text>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>First Name</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="First Name"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Last Name</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              value={lastName}
              onChangeText={setLastName}
              placeholder="Last Name"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Phone Number</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              value={phone}
              onChangeText={setPhone}
              placeholder="+1 (555) 000-0000"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
            />
          </View>

          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={handleUpdateProfile}
            disabled={isUpdating}
          >
            <Text style={[styles.saveButtonText, { color: colors.onPrimary }]}>
              {isUpdating ? 'Saving...' : 'Save Profile'}
            </Text>
          </TouchableOpacity>
        </Card>

        {/* Password Security Card */}
        <Card variant="outlined" style={styles.card}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Security & Password</Text>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Current Password</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>New Password</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.passwordButton, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, borderWidth: 1 }]}
            onPress={handleChangePassword}
            disabled={isUpdating}
          >
            <Text style={[styles.passwordButtonText, { color: colors.text }]}>Update Password</Text>
          </TouchableOpacity>
        </Card>

        {/* Logout Button */}
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}
          onPress={logout}
        >
          <Text style={[styles.logoutButtonText, { color: colors.danger }]}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
  },
  scroll: {
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  header: {
    marginBottom: spacing.xs,
  },
  title: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xxl,
  },
  email: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    marginTop: 2,
  },
  card: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.md,
    marginBottom: spacing.xs,
  },
  inputGroup: {
    gap: 4,
  },
  label: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2DDD3',
    borderRadius: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: typography.fontSize.sm,
    backgroundColor: '#FFFFFF',
  },
  saveButton: {
    backgroundColor: '#527C7A',
    paddingVertical: spacing.sm,
    borderRadius: spacing.xs,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  saveButtonText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xs,
    color: '#FFFFFF',
  },
  passwordButton: {
    backgroundColor: '#252B2C',
    paddingVertical: spacing.sm,
    borderRadius: spacing.xs,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  passwordButtonText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xs,
    color: '#FFFFFF',
  },
  logoutButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingVertical: spacing.sm,
    borderRadius: spacing.xs,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  logoutButtonText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.sm,
    color: '#DC2626',
  },
});
