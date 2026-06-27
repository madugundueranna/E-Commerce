import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { register } from '../../lib/api/authApi';
import { showToast } from '../../components/Toast';

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: () => router.push({ pathname: '/(auth)/verify-otp', params: { email: form.email } }),
    onError: (err) => {
      if (err.errors?.length) {
        const map = {};
        err.errors.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
      } else {
        showToast(err.message || 'Registration failed', 'error');
      }
    },
  });

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: insets.top + 16 }} className="px-4 mb-8">
          <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-6">
            <Ionicons name="chevron-back" size={20} color="#fff" />
          </TouchableOpacity>
          <Text className="text-3xl font-bold text-gray-900">Create Account</Text>
          <Text className="text-gray-500 mt-1">Join ShopApp to start shopping</Text>
        </View>
        <View className="px-4 gap-4">
          <Input label="Full Name" placeholder="Enter your name" value={form.name} onChangeText={set('name')} error={errors.name} autoCapitalize="words" />
          <Input label="Email" placeholder="Enter your email" value={form.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" />
          <Input label="Phone" placeholder="10-digit mobile number" value={form.phone} onChangeText={set('phone')} error={errors.phone} keyboardType="phone-pad" maxLength={10} />
          <View className="gap-1">
            <Text className="text-gray-700 font-medium text-sm">Password</Text>
            <View className="flex-row items-center bg-gray-100 rounded-xl border border-transparent overflow-hidden">
              <View className="flex-1">
                <Input placeholder="Min 8 chars, A-Z, a-z, 0-9" value={form.password} onChangeText={set('password')} secureTextEntry={!showPwd} autoCapitalize="none" inputClassName="bg-transparent" className="flex-1" />
              </View>
              <TouchableOpacity onPress={() => setShowPwd((v) => !v)} className="px-4">
                <Ionicons name={showPwd ? 'eye-off' : 'eye'} size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {errors.password && <Text className="text-red-500 text-xs">{errors.password}</Text>}
          </View>
          <PrimaryButton title="Create Account" loading={mutation.isPending} onPress={() => mutation.mutate(form)} className="mt-2" />
          <View className="flex-row justify-center gap-1 mt-2">
            <Text className="text-gray-500 text-sm">Already have an account?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}><Text className="text-gray-900 font-semibold text-sm">Sign In</Text></TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
