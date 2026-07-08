import { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import Header from '../../components/Header';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { updateMe } from '../../lib/api/userApi';
import { createAddress } from '../../lib/api/addressApi';
import useAuthStore from '../../store/authStore';
import { showToast } from '../../components/Toast';

const EMPTY_FORM = {
  name: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
};

const validate = (form) => {
  const errs = {};
  if (!form.name.trim()) errs.name = 'Name is required';
  if (!form.phone.trim()) errs.phone = 'Phone is required';
  else if (!/^[6-9]\d{9}$/.test(form.phone)) errs.phone = 'Enter a valid 10-digit mobile number';
  if (!form.addressLine1.trim()) errs.addressLine1 = 'Address is required';
  if (!form.city.trim()) errs.city = 'City is required';
  if (!form.state.trim()) errs.state = 'State is required';
  if (!form.pincode.trim()) errs.pincode = 'Pincode is required';
  else if (!/^\d{6}$/.test(form.pincode)) errs.pincode = 'Enter a valid 6-digit pincode';
  return errs;
};

// Reached after Google Sign-In when the backend reports profileComplete: false
// (no phone / no default address yet). Collects exactly what the backend's
// isProfileComplete() checks for — phone + a default address — then hands
// off to the same updateMe / createAddress endpoints the rest of the app uses.
export default function CompleteProfileScreen() {
  const qc = useQueryClient();
  const { name: googleName, email, avatar } = useLocalSearchParams();
  const setUser = useAuthStore((s) => s.setUser);

  const [form, setForm] = useState({ ...EMPTY_FORM, name: googleName || '' });
  const [errors, setErrors] = useState({});

  const set = (key) => (val) => {
    setForm((f) => ({ ...f, [key]: val }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const mutation = useMutation({
    mutationFn: async (values) => {
      const { user: updatedUser } = await updateMe({ name: values.name, phone: values.phone });
      await createAddress({
        fullName: values.name,
        phone: values.phone,
        addressLine1: values.addressLine1,
        addressLine2: values.addressLine2,
        city: values.city,
        state: values.state,
        pincode: values.pincode,
        country: values.country,
        type: 'home',
        isDefault: true,
      });
      return updatedUser;
    },
    onSuccess: (updatedUser) => {
      setUser({ ...updatedUser, profileComplete: true });
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['addresses'] });
      showToast('Profile completed!');
      router.replace('/(tabs)/home');
    },
    onError: (err) => {
      if (err.errors?.length) {
        const map = {};
        err.errors.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
        showToast('Please fix the errors below', 'error');
      } else if (!err.status) {
        showToast('Cannot connect to server. Check your internet.', 'error');
      } else {
        showToast(err.message || 'Could not save your profile. Please try again.', 'error');
      }
    },
  });

  const handleSubmit = () => {
    const errs = validate(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    mutation.mutate(form);
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-gray-50" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title="Complete Your Profile" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 110 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View className="bg-white rounded-2xl p-4 items-center gap-2">
          {avatar ? (
            <Image source={{ uri: avatar }} style={{ width: 64, height: 64, borderRadius: 32 }} />
          ) : (
            <View className="w-16 h-16 rounded-full bg-black items-center justify-center">
              <MaterialIcons name="person" size={28} color="#fff" />
            </View>
          )}
          {!!email && <Text className="text-gray-500 text-sm">{email}</Text>}
          <Text className="text-gray-400 text-xs text-center">
            Just a few more details to start shopping
          </Text>
        </View>

        <View className="bg-white rounded-2xl p-4 gap-4">
          <Text className="font-bold text-gray-900 text-sm">Contact Details</Text>
          <Input label="Full Name" value={form.name} onChangeText={set('name')} error={errors.name} placeholder="Your name" autoCapitalize="words" />
          <Input label="Phone" value={form.phone} onChangeText={set('phone')} error={errors.phone} placeholder="10-digit mobile number" keyboardType="phone-pad" maxLength={10} />
        </View>

        <View className="bg-white rounded-2xl p-4 gap-4">
          <Text className="font-bold text-gray-900 text-sm">Delivery Address</Text>
          <Input label="Address Line 1" value={form.addressLine1} onChangeText={set('addressLine1')} error={errors.addressLine1} placeholder="House no., building, street" />
          <Input label="Address Line 2 (optional)" value={form.addressLine2} onChangeText={set('addressLine2')} placeholder="Area, locality, landmark" />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Input label="City" value={form.city} onChangeText={set('city')} error={errors.city} placeholder="City" autoCapitalize="words" />
            </View>
            <View className="flex-1">
              <Input label="Pincode" value={form.pincode} onChangeText={set('pincode')} error={errors.pincode} placeholder="6 digits" keyboardType="number-pad" maxLength={6} />
            </View>
          </View>
          <Input label="State" value={form.state} onChangeText={set('state')} error={errors.state} placeholder="State" autoCapitalize="words" />
          <Input label="Country" value={form.country} onChangeText={set('country')} placeholder="Country" autoCapitalize="words" />
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 px-4 py-4 bg-white border-t border-gray-100">
        <PrimaryButton title="Save & Continue" loading={mutation.isPending} onPress={handleSubmit} />
      </View>
    </KeyboardAvoidingView>
  );
}
