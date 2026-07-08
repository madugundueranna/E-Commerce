import { useState, useEffect } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Header from '../../components/Header';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { getMe, updateMe } from '../../lib/api/userApi';
import useAuthStore from '../../store/authStore';
import { showToast } from '../../components/Toast';
import { router } from 'expo-router';

export default function EditProfileScreen() {
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const { data } = useQuery({ queryKey: ['me'], queryFn: getMe });
  const profile = data?.user || data;
  const [form, setForm] = useState({ name: '', phone: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => { if (profile) setForm({ name: profile.name || '', phone: profile.phone || '' }); }, [profile]);

  const mutation = useMutation({
    mutationFn: updateMe,
    onSuccess: (d) => {
      const updated = d?.user || d;
      setUser(updated);
      qc.invalidateQueries({ queryKey: ['me'] });
      showToast('Profile updated!');
      router.back();
    },
    onError: (err) => {
      if (err.errors?.length) { const map = {}; err.errors.forEach((e) => { map[e.field] = e.message; }); setErrors(map); }
      else showToast(err.message || 'Error', 'error');
    },
  });

  return (
    <KeyboardAvoidingView className="flex-1 bg-gray-50" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Edit Profile" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}>
        <View className="bg-white rounded-2xl p-4 gap-4">
          <Input label="Full Name" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} error={errors.name} placeholder="Your name" autoCapitalize="words" />
          <Input label="Phone" value={form.phone} onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))} error={errors.phone} placeholder="10-digit number" keyboardType="phone-pad" maxLength={10} />
        </View>
      </ScrollView>
      <View className="absolute bottom-0 left-0 right-0 px-4 py-4 bg-white border-t border-gray-100">
        <PrimaryButton title="Save Changes" loading={mutation.isPending} onPress={() => mutation.mutate(form)} />
      </View>
    </KeyboardAvoidingView>
  );
}
