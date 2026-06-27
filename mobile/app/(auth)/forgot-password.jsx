import { useState } from 'react';
import { View, Text, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { forgotPassword } from '../../lib/api/authApi';
import { showToast } from '../../components/Toast';

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const mutation = useMutation({
    mutationFn: () => forgotPassword({ email }),
    onSuccess: () => setSent(true),
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });
  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-1 px-4" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
        <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-8">
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </TouchableOpacity>
        {!sent ? (
          <>
            <Text className="text-3xl font-bold text-gray-900 mb-2">Forgot Password</Text>
            <Text className="text-gray-500 mb-8">Enter your email to receive a reset link</Text>
            <Input label="Email" placeholder="Enter your email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <PrimaryButton title="Send Reset Link" loading={mutation.isPending} onPress={() => mutation.mutate()} className="mt-6" disabled={!email} />
          </>
        ) : (
          <View className="flex-1 items-center justify-center gap-4">
            <View className="w-20 h-20 rounded-full bg-green-50 items-center justify-center">
              <Ionicons name="mail-outline" size={36} color="#22C55E" />
            </View>
            <Text className="text-2xl font-bold text-gray-900 text-center">Check your inbox</Text>
            <Text className="text-gray-500 text-center">We sent a password reset link to{'\n'}<Text className="text-gray-900 font-semibold">{email}</Text></Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')} className="mt-4">
              <Text className="text-gray-900 font-semibold">Back to Sign In</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
