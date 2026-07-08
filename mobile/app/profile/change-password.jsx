import { useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import Header from '../../components/Header';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { changePassword } from '../../lib/api/userApi';
import { showToast } from '../../components/Toast';

export default function ChangePasswordScreen() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const set = (key) => (val) => {
    setForm((f) => ({ ...f, [key]: val }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const mutation = useMutation({
    mutationFn: () => changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
    onSuccess: () => { showToast('Password changed!'); router.back(); },
    onError: (err) => {
      if (err.errors?.length) { const map = {}; err.errors.forEach((e) => { map[e.field] = e.message; }); setErrors(map); }
      else showToast(err.message || 'Error', 'error');
    },
  });

  const handleSubmit = () => {
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Current password is required';
    if (!form.newPassword) errs.newPassword = 'New password is required';
    else if (form.newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    if (!form.confirmPassword) errs.confirmPassword = 'Please confirm your new password';
    else if (form.newPassword !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    mutation.mutate();
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-gray-50" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Change Password" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}>
        <View className="bg-white rounded-2xl p-4 gap-4">
          <Input label="Current Password" value={form.currentPassword} onChangeText={set('currentPassword')} error={errors.currentPassword} secureTextEntry placeholder="Enter current password" autoCapitalize="none" />
          <Input label="New Password" value={form.newPassword} onChangeText={set('newPassword')} error={errors.newPassword} secureTextEntry placeholder="At least 8 characters" autoCapitalize="none" />
          <Input label="Confirm New Password" value={form.confirmPassword} onChangeText={set('confirmPassword')} error={errors.confirmPassword} secureTextEntry placeholder="Repeat new password" autoCapitalize="none" />
        </View>
      </ScrollView>
      <View className="absolute bottom-0 left-0 right-0 px-4 py-4 bg-white border-t border-gray-100">
        <PrimaryButton title="Update Password" loading={mutation.isPending} onPress={handleSubmit} />
      </View>
    </KeyboardAvoidingView>
  );
}
