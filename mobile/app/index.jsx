import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import useAuthStore from '../store/authStore';

export default function SplashScreen() {
  const { isHydrated, accessToken } = useAuthStore();
  useEffect(() => {
    if (!isHydrated) return;
    if (accessToken) router.replace('/(tabs)/home');
    else router.replace('/(auth)/welcome');
  }, [isHydrated, accessToken]);
  return (
    <View className="flex-1 bg-white items-center justify-center">
      <ActivityIndicator size="large" color="#000" />
    </View>
  );
}
