import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import { register } from '../../lib/api/authApi';
import { showToast } from '../../components/Toast';

const validate = (form) => {
  const errs = {};
  if (!form.name.trim())
    errs.name = 'Full name is required';

  if (!form.email.trim())
    errs.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    errs.email = 'Enter a valid email address';

  if (!form.phone.trim())
    errs.phone = 'Phone number is required';
  else if (!/^\d{10}$/.test(form.phone))
    errs.phone = 'Enter a valid 10-digit mobile number';

  if (!form.password)
    errs.password = 'Password is required';
  else if (form.password.length < 8)
    errs.password = 'Password must be at least 8 characters';
  else if (!/(?=.*[a-z])/.test(form.password))
    errs.password = 'Password must contain a lowercase letter';
  else if (!/(?=.*[A-Z])/.test(form.password))
    errs.password = 'Password must contain an uppercase letter';
  else if (!/(?=.*\d)/.test(form.password))
    errs.password = 'Password must contain a number';

  return errs;
};

export default function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);

  const setField = (key) => (val) => {
    setForm((f) => ({ ...f, [key]: val }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: () => router.push({ pathname: '/(auth)/verify-otp', params: { email: form.email } }),
    onError: (err) => {
      if (err.errors?.length) {
        const map = {};
        err.errors.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
        showToast('Please fix the errors below', 'error');
      } else if (err.status === 409) {
        setErrors({ email: 'This email is already registered' });
        showToast('Email already registered. Try signing in.', 'error');
      } else if (!err.status) {
        showToast('Cannot connect to server. Check your internet or try again.', 'error');
      } else {
        showToast(err.message || 'Registration failed. Please try again.', 'error');
      }
    },
  });

  const handleSubmit = () => {
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      showToast('Please fix the errors below', 'error');
      return;
    }
    setErrors({});
    mutation.mutate(form);
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ paddingTop: insets.top + 16 }} className="px-4 mb-8">
          <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(auth)/welcome')} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-6">
            <MaterialIcons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <Text className="text-3xl font-bold text-gray-900">Create Account</Text>
          <Text className="text-gray-500 mt-1">Join ShopApp to start shopping</Text>
        </View>

        <View className="px-4 gap-4">
          <Input
            label="Full Name"
            placeholder="Enter your full name"
            value={form.name}
            onChangeText={setField('name')}
            error={errors.name}
            autoCapitalize="words"
          />

          <Input
            label="Email"
            placeholder="Enter your email"
            value={form.email}
            onChangeText={setField('email')}
            error={errors.email}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Input
            label="Phone Number"
            placeholder="10-digit mobile number"
            value={form.phone}
            onChangeText={setField('phone')}
            error={errors.phone}
            keyboardType="phone-pad"
            maxLength={10}
          />

          <View className="gap-1">
            <Text className="text-gray-700 font-medium text-sm">Password</Text>
            <View className={`flex-row items-center bg-gray-100 rounded-xl border overflow-hidden ${errors.password ? 'border-red-400' : 'border-transparent'}`}>
              <View className="flex-1">
                <Input
                  placeholder="Min 8 chars, A-Z, a-z, 0-9"
                  value={form.password}
                  onChangeText={setField('password')}
                  secureTextEntry={!showPwd}
                  autoCapitalize="none"
                  autoCorrect={false}
                  inputClassName="bg-transparent"
                  className="flex-1"
                />
              </View>
              <TouchableOpacity onPress={() => setShowPwd((v) => !v)} className="px-4">
                <MaterialIcons name={showPwd ? 'visibility-off' : 'visibility'} size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {errors.password ? (
              <Text className="text-red-500 text-xs mt-1">{errors.password}</Text>
            ) : (
              <Text className="text-gray-400 text-xs mt-1">Must be 8+ chars with uppercase, lowercase, and a number</Text>
            )}
          </View>

          <PrimaryButton
            title="Create Account"
            loading={mutation.isPending}
            onPress={handleSubmit}
            className="mt-2"
          />

          <View className="flex-row items-center gap-3 my-1">
            <View className="flex-1 h-px bg-gray-100" />
            <Text className="text-gray-400 text-xs">OR</Text>
            <View className="flex-1 h-px bg-gray-100" />
          </View>
          <GoogleSignInButton />

          <View className="flex-row justify-center gap-1 mt-2">
            <Text className="text-gray-500 text-sm">Already have an account?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
              <Text className="text-gray-900 font-semibold text-sm">Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
