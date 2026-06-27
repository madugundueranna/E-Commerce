import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Header from '../../components/Header';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { createAddress, updateAddress, getAddresses } from '../../lib/api/addressApi';
import { showToast } from '../../components/Toast';

const TYPES = ['home', 'work', 'other'];

export default function AddAddressScreen() {
  const qc = useQueryClient();
  const { addressId } = useLocalSearchParams();
  const isEdit = !!addressId;
  const [form, setForm] = useState({ fullName: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', pincode: '', type: 'home', isDefault: false });
  const [errors, setErrors] = useState({});
  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const { data: addrData } = useQuery({ queryKey: ['addresses'], queryFn: getAddresses, enabled: isEdit });
  useEffect(() => {
    if (isEdit && addrData) {
      const addresses = addrData?.addresses || addrData || [];
      const existing = addresses.find((a) => a.addressId === addressId);
      if (existing) setForm({ fullName: existing.fullName, phone: existing.phone, addressLine1: existing.addressLine1, addressLine2: existing.addressLine2 || '', city: existing.city, state: existing.state, pincode: existing.pincode, type: existing.type || 'home', isDefault: existing.isDefault });
    }
  }, [isEdit, addrData, addressId]);

  const mutation = useMutation({
    mutationFn: isEdit ? (body) => updateAddress(addressId, body) : createAddress,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addresses'] }); router.back(); showToast(isEdit ? 'Address updated!' : 'Address saved!'); },
    onError: (err) => {
      if (err.errors?.length) { const map = {}; err.errors.forEach((e) => { map[e.field] = e.message; }); setErrors(map); }
      else showToast(err.message || 'Error', 'error');
    },
  });

  return (
    <KeyboardAvoidingView className="flex-1 bg-gray-50" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Header title={isEdit ? 'Edit Address' : 'Add Address'} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}>
        <View className="bg-white rounded-2xl p-4 gap-4">
          <Input label="Full Name" value={form.fullName} onChangeText={set('fullName')} error={errors.fullName} placeholder="Recipient name" autoCapitalize="words" />
          <Input label="Phone" value={form.phone} onChangeText={set('phone')} error={errors.phone} placeholder="10-digit number" keyboardType="phone-pad" maxLength={10} />
          <Input label="Address Line 1" value={form.addressLine1} onChangeText={set('addressLine1')} error={errors.addressLine1} placeholder="House no, street, area" />
          <Input label="Address Line 2 (optional)" value={form.addressLine2} onChangeText={set('addressLine2')} placeholder="Landmark, locality" />
          <View className="flex-row gap-3">
            <View className="flex-1"><Input label="City" value={form.city} onChangeText={set('city')} error={errors.city} placeholder="City" autoCapitalize="words" /></View>
            <View className="flex-1"><Input label="Pincode" value={form.pincode} onChangeText={set('pincode')} error={errors.pincode} placeholder="6 digits" keyboardType="number-pad" maxLength={6} /></View>
          </View>
          <Input label="State" value={form.state} onChangeText={set('state')} error={errors.state} placeholder="State" autoCapitalize="words" />
          <View className="gap-2">
            <Text className="text-gray-700 font-medium text-sm">Address Type</Text>
            <View className="flex-row gap-2">
              {TYPES.map((t) => (
                <TouchableOpacity key={t} onPress={() => set('type')(t)} className={`px-4 py-2 rounded-full border ${form.type === t ? 'bg-black border-black' : 'bg-white border-gray-200'}`}>
                  <Text className={`capitalize text-sm font-medium ${form.type === t ? 'text-white' : 'text-gray-600'}`}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-gray-700 font-medium">Set as Default</Text>
            <Switch value={form.isDefault} onValueChange={(v) => set('isDefault')(v)} trackColor={{ true: '#000', false: '#E5E7EB' }} thumbColor="#fff" />
          </View>
        </View>
      </ScrollView>
      <View className="absolute bottom-0 left-0 right-0 px-4 py-4 bg-white border-t border-gray-100">
        <PrimaryButton title={isEdit ? 'Update Address' : 'Save Address'} loading={mutation.isPending} onPress={() => mutation.mutate(form)} />
      </View>
    </KeyboardAvoidingView>
  );
}
