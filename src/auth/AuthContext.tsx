import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { TOKEN_KEY } from '@/constants/constant';

type AuthContextType = {
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

// Dummy token for development only
const DUMMY_TOKEN = 'dummy-jwt-token-for-testing';
const API_URL = process.env.EXPO_PUBLIC_API_URL;

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        if (Platform.OS !== 'web') {
          const savedToken =
            await SecureStore.getItemAsync(TOKEN_KEY);

          setToken(savedToken);
        }
      } catch (error) {
        console.error('Unable to restore session', error);
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  // Dummy login: no API call
  async function login(email: string, password: string) {
    // if (!email.trim() || !password) {
    //   throw new Error('Email and password are required');
    // }

    // if (Platform.OS !== 'web') {
    //   await SecureStore.setItemAsync(TOKEN_KEY, DUMMY_TOKEN);
    // }

    // setToken(DUMMY_TOKEN);
    if (!email.trim() || !password) {
      throw new Error('Email and password are required');
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Login failed');
      }

      const { token, user } = result.data;

      // Persist token on native platforms
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
      }

      // Update authentication state
      setToken(token);

      // Optional: save user details in your AuthContext
      // setUser(user);

      return user;
    } catch (error) {
      throw error;
    }
  }

  async function logout() {
    try {
      const token1 = Platform.OS === 'web' ? token : await SecureStore.getItemAsync(TOKEN_KEY);
      if (token1) {
        try {
          await fetch(`${API_URL}/api/auth/logout`, {
            method: 'POST',
            headers: {
              Authorization: `${token1}`,
              Accept: 'application/json',
            },
          });
        } catch (error) {
          console.error('Server logout failed:', error);
        }
      }
    } finally {
      if (Platform.OS !== 'web') {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      }
      setToken(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{ token, loading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}