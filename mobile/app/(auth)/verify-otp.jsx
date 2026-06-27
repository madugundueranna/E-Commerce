import { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import OTPInput from '../../components/OTPInput';
import { PrimaryButton } from '../../components/Button';
import { verifyOtp, resendOtp } from '../../lib/api/authApi';
import useAuthStore from '../../store/authStore';
import { showToast } from '../../components/Toast';

export default function VerifyOtpScreen() {
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams();
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(30);
  const setAuth = useAuthStore((s) => s.setAuth);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => setTimer((t) => (t > 0 ? t - 1 : 0)), 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const verifyMutation = useMutation({
    mutationFn: () => verifyOtp({ email, code: otp }),
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken);
      router.replace('/(tabs)/home');
    },
    onError: (err) => showToast(err.message || 'Invalid OTP', 'error'),
  });

  const resendMutation = useMutation({
    mutationFn: () => resendOtp({ email }),
    onSuccess: () => { setTimer(30); showToast('OTP sent!'); },
    onError: (err) => showToast(err.message || 'Failed to resend', 'error'),
  });

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-1 px-6" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
        <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-8">
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text className="text-3xl font-bold text-gray-900 mb-2">Verify Email</Text>
        <Text className="text-gray-500 mb-8">Enter the 6-digit OTP sent to{'\n'}<Text className="text-gray-900 font-semibold">{email}</Text></Text>
        <OTPInput length={6} value={otp} onChange={setOtp} />
        <PrimaryButton title="Verify OTP" loading={verifyMutation.isPending} onPress={() => verifyMutation.mutate()} disabled={otp.length < 6} className="mt-8" />
        <View className="flex-row justify-center gap-1 mt-4">
          <Text className="text-gray-500 text-sm">{timer > 0 ? `Resend OTP in ${timer}s` : "Didn't receive it?"}</Text>
          {timer === 0 && (
            <TouchableOpacity onPress={() => resendMutation.mutate()} disabled={resendMutation.isPending}>
              <Text className="text-gray-900 font-semibold text-sm">Resend</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
