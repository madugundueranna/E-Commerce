import { useState } from 'react';
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { forgotPassword } from '../../lib/api/authApi';
import { showToast } from '../../components/Toast';

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');

  const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

  const mutation = useMutation({
    mutationFn: () => forgotPassword({ email: email.trim() }),
    onSuccess: () => {
      showToast('OTP sent to your email');
      router.replace({ pathname: '/(auth)/verify-otp', params: { email: email.trim(), mode: 'reset' } });
    },
    onError: (err) => showToast(err.message || 'Error sending OTP', 'error'),
  });

  const handleSubmit = () => {
    if (!email.trim()) { showToast('Please enter your email', 'error'); return; }
    if (!isValidEmail(email)) { showToast('Please enter a valid email address', 'error'); return; }
    mutation.mutate();
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-1 px-4" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(auth)/login')} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-8">
          <MaterialIcons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text className="text-3xl font-bold text-gray-900 mb-2">Forgot Password</Text>
        <Text className="text-gray-500 mb-8">Enter your email to receive a one-time code</Text>
        <Input
          label="Email"
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <PrimaryButton
          title="Send OTP"
          loading={mutation.isPending}
          onPress={handleSubmit}
          className="mt-6"
          disabled={!email.trim() || mutation.isPending}
        />
        <TouchableOpacity onPress={() => router.replace('/(auth)/login')} className="mt-6 items-center">
          <Text className="text-gray-500 text-sm">Back to <Text className="text-gray-900 font-semibold">Sign In</Text></Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
