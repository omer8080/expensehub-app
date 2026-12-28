import { useState } from 'react';
import { View, Alert } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function ResetPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Validation', 'Please enter your email.');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        Alert.alert(
          'Unable to reset the password.',
          result.message || 'Something went wrong.'
        );
        return;
      }

      Alert.alert('Success', result.message);

      // Clear form after successful reset
      setEmail('');
    } catch (error) {
      console.error('Reset error:', error);
      Alert.alert(
        'Network error',
        'Unable to connect to the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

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
          Reset Password
        </Text>

        <Text variant="bodyLarge">
          Enter your email address and we'll help you
          reset your password.
        </Text>
      </View>

      <View style={{ gap: 16 }}>
        <TextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          activeOutlineColor="#2563EB"
          left={<TextInput.Icon icon="email-outline" />}
        />

        <Button
          mode="contained"
          icon="lock-reset"
          onPress={handleResetPassword}
          disabled={
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
          }
          contentStyle={{ minHeight: 48 }}
          loading={loading}
        >
          Reset Password
        </Button>
      </View>
    </View>
  );
}