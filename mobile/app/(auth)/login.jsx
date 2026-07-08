import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import { login } from '../../lib/api/authApi';
import useAuthStore from '../../store/authStore';
import { showToast } from '../../components/Toast';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setAuth(data.user, data.accessToken, data.refreshToken);
      router.replace('/(tabs)/home');
    },
    onError: (err) => {
      if (err.errors?.length) {
        const map = {};
        err.errors.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
      } else if (err.status === 401) {
        showToast('Incorrect email or password', 'error');
      } else if (err.status === 403) {
        showToast(err.message || 'Account not verified or banned', 'error');
      } else if (!err.status) {
        showToast('Cannot connect to server. Check your internet.', 'error');
      } else {
        showToast(err.message || 'Login failed. Please try again.', 'error');
      }
    },
  });

  const handleSubmit = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email';
    if (!form.password) errs.password = 'Password is required';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    mutation.mutate(form);
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: insets.top + 16 }} className="px-4 mb-8">
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(auth)/welcome')} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-6">
            <MaterialIcons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <Text className="text-3xl font-bold text-gray-900">Welcome Back</Text>
          <Text className="text-gray-500 mt-1">Sign in to your ShopApp account</Text>
        </View>
        <View className="px-4 gap-4">
          <Input label="Email" placeholder="Enter your email" value={form.email} onChangeText={(v) => setForm((f) => ({ ...f, email: v }))} error={errors.email} keyboardType="email-address" autoCapitalize="none" />
          <View className="gap-1">
            <Text className="text-gray-700 font-medium text-sm">Password</Text>
            <View className="flex-row items-center bg-gray-100 rounded-xl overflow-hidden">
              <View className="flex-1">
                <Input placeholder="Your password" value={form.password} onChangeText={(v) => setForm((f) => ({ ...f, password: v }))} secureTextEntry={!showPwd} autoCapitalize="none" inputClassName="bg-transparent" />
              </View>
              <TouchableOpacity onPress={() => setShowPwd((v) => !v)} className="px-4">
                <MaterialIcons name={showPwd ? 'visibility-off' : 'visibility'} size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {errors.password && <Text className="text-red-500 text-xs">{errors.password}</Text>}
          </View>
          <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} className="self-end">
            <Text className="text-gray-500 text-sm">Forgot Password?</Text>
          </TouchableOpacity>
          <PrimaryButton title="Sign In" loading={mutation.isPending} onPress={handleSubmit} />

          <View className="flex-row items-center gap-3 my-1">
            <View className="flex-1 h-px bg-gray-100" />
            <Text className="text-gray-400 text-xs">OR</Text>
            <View className="flex-1 h-px bg-gray-100" />
          </View>
          <GoogleSignInButton />

          <View className="flex-row justify-center gap-1 mt-2">
            <Text className="text-gray-500 text-sm">Don't have an account?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/register')}><Text className="text-gray-900 font-semibold text-sm">Create one</Text></TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
