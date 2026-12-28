import { useState } from 'react';
import { View, Alert } from 'react-native';
import { router } from 'expo-router';
import { Button, Text, TextInput } from 'react-native-paper';
import { useAuth } from '../../auth/AuthContext';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();

  const handleLogin = async () => {
    try {
      await login(email.trim(), password);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Login failed';
      Alert.alert('Login failed', message);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        padding: 24,
        gap: 20,
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
      }}
    >
      <View style={{ gap: 8 }}>
        <Text
          variant="headlineLarge"
          style={{ color: '#1D4ED8' }}
          testID='login-welcome-msg-block'
        >
          Welcome Back
        </Text>

        <Text variant="bodyLarge">
          Sign in to continue to your account.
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
          testID='login-email-input'
        />

        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          mode="outlined"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          activeOutlineColor="#2563EB"
          left={<TextInput.Icon icon="lock-outline" />}
          right={
            <TextInput.Icon
              icon={showPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowPassword(!showPassword)}
            />
          }
          testID='login-password-input'
        />

        <Button
          mode="contained"
          icon="login"
          onPress={handleLogin}
          disabled={!email.trim() || !password}
          contentStyle={{ minHeight: 48 }}
          testID='login-button'
        >
          Login
        </Button>

        <Button
          mode="text"
          onPress={() => router.push('/reset-password')}
          testID='reset-password-button'
        >
          Reset Password
        </Button>

        <Button
          mode="outlined"
          icon="account-plus-outline"
          onPress={() => router.push('/register')}
          contentStyle={{ minHeight: 48 }}
          testID='register-account-button'
        >
          Register Account
        </Button>
      </View>
    </View>
  );
}