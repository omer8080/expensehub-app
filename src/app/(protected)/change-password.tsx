import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Button, Text, TextInput } from 'react-native-paper';
import { TOKEN_KEY } from '@/constants/constant';
import { useAuth } from '@/auth/AuthContext';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function ChangePasswordScreen() {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const {logout} = useAuth();

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const passwordsMatch =
    newPassword.length > 0 &&
    newPassword === confirmPassword;

  const canUpdate =
    oldPassword.length > 0 &&
    newPassword.length >= 8 &&
    passwordsMatch;


  const handleUpdatePassword = async () => {
    if (!canUpdate) return;

    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!token) {
        throw new Error('Session expired. Please log in again.');
      }

      // Step 1: Change the password.
      const response = await fetch(
        `${API_URL}/api/auth/change-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `${token}`,
            Accept: 'application/json',
          },
          body: JSON.stringify({
            oldPassword,
            newPassword,
            confirmPassword,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to change password.'
        );
      }

      // Step 3: Clear the local session.
      await logout();

      // Step 4: Show confirmation.
      Alert.alert(
        'Password Changed',
        'Your password has been changed successfully. Please log in again.'
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Password update failed.';

      Alert.alert('Error', message);
    }
  }

  return (
    <View
      style={{
        flex: 1,
        padding: 24,
        gap: 20,
        backgroundColor: '#FFFFFF',
      }}
    >

      <View style={{ gap: 8 }}>
        <Text
          variant="headlineLarge"
          style={{ color: '#1D4ED8' }}
        >
          Change Password
        </Text>

        <Text variant="bodyLarge">
          Enter your current password and choose a new one.
        </Text>
      </View>

      <View style={{ gap: 16 }}>
        <TextInput
          label="Old Password"
          value={oldPassword}
          onChangeText={setOldPassword}
          mode="outlined"
          secureTextEntry={!showOldPassword}
          autoCapitalize="none"
          activeOutlineColor="#2563EB"
          left={<TextInput.Icon icon="lock-outline" />}
          right={
            <TextInput.Icon
              icon={showOldPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowOldPassword(!showOldPassword)}
            />
          }
        />

        <TextInput
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          mode="outlined"
          secureTextEntry={!showNewPassword}
          autoCapitalize="none"
          activeOutlineColor="#2563EB"
          left={<TextInput.Icon icon="lock-plus-outline" />}
          right={
            <TextInput.Icon
              icon={showNewPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowNewPassword(!showNewPassword)}
            />
          }
        />

        <TextInput
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          mode="outlined"
          secureTextEntry={!showConfirmPassword}
          autoCapitalize="none"
          activeOutlineColor="#2563EB"
          left={<TextInput.Icon icon="lock-check-outline" />}
          right={
            <TextInput.Icon
              icon={showConfirmPassword ? 'eye-off' : 'eye'}
              onPress={() =>
                setShowConfirmPassword(!showConfirmPassword)
              }
            />
          }
          error={
            confirmPassword.length > 0 && !passwordsMatch
          }
        />

        {confirmPassword.length > 0 && !passwordsMatch && (
          <Text variant="bodySmall" style={{ color: '#DC2626' }}>
            Passwords do not match.
          </Text>
        )}

        {newPassword.length > 0 && newPassword.length < 8 && (
          <Text variant="bodySmall" style={{ color: '#DC2626' }}>
            New password must be at least 8 characters.
          </Text>
        )}

        <Button
          mode="contained"
          icon="content-save"
          onPress={handleUpdatePassword}
          disabled={!canUpdate}
          contentStyle={{ minHeight: 48 }}
        >
          Update Password
        </Button>
      </View>
    </View>
  );
}