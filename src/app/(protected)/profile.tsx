import { View } from 'react-native';
import { Button } from 'react-native-paper';
import { useAuth } from '../../auth/AuthContext';
import ChangePasswordScreen from './change-password';

export default function ProfileScreen() {
  const { logout } = useAuth();

  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  return (
    <View
      style={{
        flex: 1,
        padding: 24,
        backgroundColor: '#FFFFFF',
      }}
    >

      <ChangePasswordScreen />

      <Button
        mode="contained"
        icon="logout"
        buttonColor="#DC2626"
        textColor="#FFFFFF"
        onPress={handleLogout}
      >
        Logout
      </Button>
    </View>
  );
}