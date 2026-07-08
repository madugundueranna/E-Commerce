import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { PrimaryButton } from '../../components/Button';
import { resetPassword } from '../../lib/api/authApi';
import { showToast } from '../../components/Toast';

function PasswordInput({ label, value, onChangeText, show, onToggleShow, placeholder }) {
  return (
    <View className="gap-1">
      <Text className="text-gray-700 font-medium text-sm">{label}</Text>
      <View className="bg-gray-100 rounded-xl border border-transparent flex-row items-center pr-2">
        <TextInput
          className="flex-1 px-4 py-3.5 text-gray-900 text-base"
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity onPress={onToggleShow} className="p-2">
          <MaterialIcons name={show ? 'visibility-off' : 'visibility'} size={20} color="#9CA3AF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { email, code } = useLocalSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validate = () => {
    if (!password) { showToast('Please enter a new password', 'error'); return false; }
    if (password.length < 8) { showToast('Password must be at least 8 characters', 'error'); return false; }
    if (!/[A-Z]/.test(password)) { showToast('Password must contain an uppercase letter', 'error'); return false; }
    if (!/[a-z]/.test(password)) { showToast('Password must contain a lowercase letter', 'error'); return false; }
    if (!/[0-9]/.test(password)) { showToast('Password must contain a number', 'error'); return false; }
    if (!confirmPassword) { showToast('Please confirm your password', 'error'); return false; }
    if (password !== confirmPassword) { showToast('Passwords do not match', 'error'); return false; }
    return true;
  };

  const mutation = useMutation({
    mutationFn: () => resetPassword({ email, code, password }),
    onSuccess: () => {
      showToast('Password reset successfully!');
      router.replace('/(auth)/login');
    },
    onError: (err) => showToast(err.message || 'Failed to reset password', 'error'),
  });

  const handleSubmit = () => {
    if (!validate()) return;
    mutation.mutate();
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View className="flex-1 px-4" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(auth)/login')}
          className="w-9 h-9 rounded-full bg-black items-center justify-center mb-8"
        >
          <MaterialIcons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text className="text-3xl font-bold text-gray-900 mb-2">Reset Password</Text>
        <Text className="text-gray-500 mb-8">Create a strong new password for your account</Text>

        <View className="gap-4">
          <PasswordInput
            label="New Password"
            placeholder="Enter new password"
            value={password}
            onChangeText={setPassword}
            show={showPassword}
            onToggleShow={() => setShowPassword((v) => !v)}
          />
          <PasswordInput
            label="Confirm Password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            show={showConfirm}
            onToggleShow={() => setShowConfirm((v) => !v)}
          />
        </View>

        <Text className="text-gray-400 text-xs mt-3 mb-6">
          Min 8 characters with uppercase, lowercase, and a number.
        </Text>

        <PrimaryButton
          title="Reset Password"
          loading={mutation.isPending}
          onPress={handleSubmit}
          disabled={!password || !confirmPassword || mutation.isPending}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
