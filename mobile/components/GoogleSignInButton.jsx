import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { googleLogin } from '../lib/api/authApi';
import useAuthStore from '../store/authStore';
import { showToast } from './Toast';

export default function GoogleSignInButton({ className = '' }) {
  const { signIn, isReady } = useGoogleAuth();
  const setAuth = useAuthStore((s) => s.setAuth);

  const mutation = useMutation({
    mutationFn: googleLogin,
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken);
      if (!data.profileComplete) {
        router.replace({
          pathname: '/(auth)/complete-profile',
          params: {
            name: data.user?.name || '',
            email: data.user?.email || '',
            avatar: data.user?.avatar || '',
          },
        });
      } else {
        router.replace('/(tabs)/home');
      }
    },
    onError: (err) => {
      if (err.status === 401) showToast('Invalid or expired Google session. Please try again.', 'error');
      else if (err.status === 403) showToast(err.message || 'This Google account cannot sign in', 'error');
      else if (!err.status) showToast('Cannot connect to server. Check your internet.', 'error');
      else showToast(err.message || 'Google Sign-In failed. Please try again.', 'error');
    },
  });

  const handlePress = async () => {
    const result = await signIn();
    if (result.type === 'success') {
      mutation.mutate({ code: result.code, redirectUri: result.redirectUri });
    } else if (result.type === 'error') {
      showToast(result.errorMessage, 'error');
    }
    // 'cancel' — user backed out of the Google consent screen, nothing to show
  };

  const loading = mutation.isPending;

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={!isReady || loading}
      activeOpacity={0.85}
      className={`flex-row items-center justify-center gap-2 border border-gray-200 bg-white rounded-xl py-4 ${(!isReady || loading) ? 'opacity-50' : ''} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color="#000" />
      ) : (
        <>
          <MaterialCommunityIcons name="google" size={18} color="#111827" />
          <Text className="text-gray-900 font-semibold text-base">Continue with Google</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
