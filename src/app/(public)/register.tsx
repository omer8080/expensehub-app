import { useState } from 'react';
import { View, Alert } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !name.trim()) {
      Alert.alert('Validation', 'Please enter your full name and email.');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/auth/register`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: email.trim(),
            name: name.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        Alert.alert(
          'Registration failed',
          result.message || 'Something went wrong.'
        );
        return;
      }

      // Access the registered user details
      const user = result.data;

      Alert.alert('Success', result.message);

      // Clear form after successful registration
      setEmail('');
      setName('');
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert(
        'Network error',
        'Unable to connect to the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ padding: 16, gap: 16 }}>
      <Text variant="headlineMedium">
        Register
      </Text>

      <TextInput
        label="Full Name"
        value={name}
        onChangeText={setName}
        mode="outlined"
        autoCapitalize="words"
      />

      <TextInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        mode="outlined"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Button
        mode="contained"
        onPress={handleRegister}
        disabled={!name.trim() || !email.trim()}
        loading={loading}
      >
        Register
      </Button>
    </View>
  );
}