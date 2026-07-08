import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Header from '../../components/Header';
import Input from '../../components/Input';
import { PrimaryButton } from '../../components/Button';
import { createAddress, updateAddress, getAddresses } from '../../lib/api/addressApi';
import { showToast } from '../../components/Toast';
import { useCurrentLocation } from '../../hooks/useLocation';

const TYPES = ['home', 'work', 'other'];

const EMPTY_FORM = {
  fullName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
  type: 'home',
  isDefault: false,
};

const validate = (form) => {
  const errs = {};
  if (!form.fullName.trim()) errs.fullName = 'Full name is required';
  if (!form.phone.trim()) errs.phone = 'Phone is required';
  else if (!/^\d{10}$/.test(form.phone)) errs.phone = 'Enter a valid 10-digit number';
  if (!form.addressLine1.trim()) errs.addressLine1 = 'Address is required';
  if (!form.city.trim()) errs.city = 'City is required';
  if (!form.state.trim()) errs.state = 'State is required';
  if (!form.pincode.trim()) errs.pincode = 'Pincode is required';
  else if (!/^\d{6}$/.test(form.pincode)) errs.pincode = 'Enter a valid 6-digit pincode';
  return errs;
};

export default function AddAddressScreen() {
  const qc = useQueryClient();
  const { addressId } = useLocalSearchParams();
  const isEdit = !!addressId;

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [locationError, setLocationError] = useState('');
  const [detectedCoords, setDetectedCoords] = useState(null);

  const { locating, requestLocation } = useCurrentLocation();

  const set = (key) => (val) => {
    setForm((f) => ({ ...f, [key]: val }));
    // Clear field-level error as user types
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Load existing address when editing
  const { data: addrData } = useQuery({
    queryKey: ['addresses'],
    queryFn: getAddresses,
    enabled: isEdit,
  });

  useEffect(() => {
    if (isEdit && addrData) {
      const addresses = addrData?.addresses || addrData || [];
      const existing = addresses.find((a) => a.addressId === addressId);
      if (existing) {
        setForm({
          fullName: existing.fullName,
          phone: existing.phone,
          addressLine1: existing.addressLine1,
          addressLine2: existing.addressLine2 || '',
          city: existing.city,
          state: existing.state,
          pincode: existing.pincode,
          country: existing.country || 'India',
          type: existing.type || 'home',
          isDefault: existing.isDefault,
        });
      }
    }
  }, [isEdit, addrData, addressId]);

  // ── "Use Current Location" handler ─────────────────────────────────────────
  const handleUseLocation = () => {
    setLocationError('');
    requestLocation({
      onSuccess: ({ coords, formFields }) => {
        setDetectedCoords(coords);
        // Merge auto-filled fields; preserve fullName, phone, type, isDefault
        setForm((f) => ({
          ...f,
          addressLine1: formFields.addressLine1 || f.addressLine1,
          addressLine2: formFields.addressLine2 || f.addressLine2,
          city: formFields.city || f.city,
          state: formFields.state || f.state,
          pincode: formFields.pincode || f.pincode,
          country: formFields.country || f.country,
        }));
        // Clear address-related validation errors that were just filled
        setErrors((e) => ({
          ...e,
          addressLine1: undefined,
          city: undefined,
          state: undefined,
          pincode: undefined,
        }));
        showToast('Address auto-filled from your location');
      },
      onError: (msg) => {
        setLocationError(msg);
      },
    });
  };

  // ── Save mutation ───────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: isEdit ? (body) => updateAddress(addressId, body) : createAddress,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      router.back();
      showToast(isEdit ? 'Address updated!' : 'Address saved!');
    },
    onError: (err) => {
      if (err.errors?.length) {
        const map = {};
        err.errors.forEach((e) => { map[e.field] = e.message; });
        setErrors(map);
      } else {
        showToast(err.message || 'Something went wrong', 'error');
      }
    },
  });

  const handleSave = () => {
    const errs = validate(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    mutation.mutate(form);
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header title={isEdit ? 'Edit Address' : 'Add Address'} />

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Use Current Location button ──────────────────────────────────── */}
        {!isEdit && (
          <TouchableOpacity
            onPress={handleUseLocation}
            disabled={locating}
            activeOpacity={0.75}
            className="bg-white rounded-2xl p-4 flex-row items-center gap-3 border border-dashed border-gray-300"
            style={locating ? { opacity: 0.7 } : undefined}
          >
            <View className="w-10 h-10 rounded-full bg-black items-center justify-center">
              {locating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <MaterialIcons name="my-location" size={18} color="#fff" />
              )}
            </View>
            <View className="flex-1">
              <Text className="font-semibold text-gray-900 text-sm">
                {locating ? 'Detecting your location…' : 'Use Current Location'}
              </Text>
              <Text className="text-gray-400 text-xs mt-0.5">
                {locating
                  ? 'Fetching GPS coordinates and address'
                  : 'Auto-fill address from GPS'}
              </Text>
            </View>
            {!locating && (
              <MaterialIcons name="chevron-right" size={20} color="#D1D5DB" />
            )}
          </TouchableOpacity>
        )}

        {/* Location error banner */}
        {!!locationError && (
          <View className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 flex-row items-start gap-2">
            <MaterialIcons name="error-outline" size={16} color="#EF4444" style={{ marginTop: 1 }} />
            <Text className="text-red-500 text-sm flex-1">{locationError}</Text>
          </View>
        )}

        {/* Detected location strip */}
        {detectedCoords && !locating && (
          <View className="bg-green-50 border border-green-100 rounded-xl px-4 py-3 flex-row items-center gap-2">
            <MaterialIcons name="check-circle" size={16} color="#16A34A" />
            <Text className="text-green-700 text-xs flex-1" numberOfLines={1}>
              Location detected · {detectedCoords.latitude.toFixed(5)}, {detectedCoords.longitude.toFixed(5)}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setDetectedCoords(null);
                setForm((f) => ({ ...f, addressLine1: '', addressLine2: '', city: '', state: '', pincode: '' }));
              }}
            >
              <MaterialIcons name="close" size={16} color="#6B7280" />
            </TouchableOpacity>
          </View>
        )}

        {/* ── Contact details ──────────────────────────────────────────────── */}
        <View className="bg-white rounded-2xl p-4 gap-4">
          <Text className="font-bold text-gray-900 text-sm">Contact Details</Text>
          <Input
            label="Full Name"
            value={form.fullName}
            onChangeText={set('fullName')}
            error={errors.fullName}
            placeholder="Recipient name"
            autoCapitalize="words"
          />
          <Input
            label="Phone"
            value={form.phone}
            onChangeText={set('phone')}
            error={errors.phone}
            placeholder="10-digit number"
            keyboardType="phone-pad"
            maxLength={10}
          />
        </View>

        {/* ── Address details ──────────────────────────────────────────────── */}
        <View className="bg-white rounded-2xl p-4 gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="font-bold text-gray-900 text-sm">Address Details</Text>
            {detectedCoords && (
              <View className="flex-row items-center gap-1">
                <MaterialIcons name="gps-fixed" size={12} color="#16A34A" />
                <Text className="text-green-600 text-xs font-medium">Auto-filled</Text>
              </View>
            )}
          </View>

          <Input
            label="Address Line 1"
            value={form.addressLine1}
            onChangeText={set('addressLine1')}
            error={errors.addressLine1}
            placeholder="House no., building, street"
          />
          <Input
            label="Address Line 2 (optional)"
            value={form.addressLine2}
            onChangeText={set('addressLine2')}
            placeholder="Area, locality, landmark"
          />

          <View className="flex-row gap-3">
            <View className="flex-1">
              <Input
                label="City"
                value={form.city}
                onChangeText={set('city')}
                error={errors.city}
                placeholder="City"
                autoCapitalize="words"
              />
            </View>
            <View className="flex-1">
              <Input
                label="Pincode"
                value={form.pincode}
                onChangeText={set('pincode')}
                error={errors.pincode}
                placeholder="6 digits"
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>
          </View>

          <Input
            label="State"
            value={form.state}
            onChangeText={set('state')}
            error={errors.state}
            placeholder="State"
            autoCapitalize="words"
          />

          <Input
            label="Country"
            value={form.country}
            onChangeText={set('country')}
            placeholder="Country"
            autoCapitalize="words"
          />
        </View>

        {/* ── Address type ─────────────────────────────────────────────────── */}
        <View className="bg-white rounded-2xl p-4 gap-4">
          <Text className="font-bold text-gray-900 text-sm">Address Type</Text>
          <View className="flex-row gap-2">
            {TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => set('type')(t)}
                className={`flex-row items-center gap-1.5 px-4 py-2 rounded-full border ${
                  form.type === t ? 'bg-black border-black' : 'bg-white border-gray-200'
                }`}
              >
                <MaterialIcons
                  name={t === 'home' ? 'home' : t === 'work' ? 'work' : 'location-on'}
                  size={14}
                  color={form.type === t ? '#fff' : '#6B7280'}
                />
                <Text
                  className={`capitalize text-sm font-medium ${
                    form.type === t ? 'text-white' : 'text-gray-600'
                  }`}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-gray-700 font-medium text-sm">Set as Default</Text>
              <Text className="text-gray-400 text-xs mt-0.5">Use this address by default at checkout</Text>
            </View>
            <Switch
              value={form.isDefault}
              onValueChange={(v) => set('isDefault')(v)}
              trackColor={{ true: '#000', false: '#E5E7EB' }}
              thumbColor="#fff"
            />
          </View>
        </View>
      </ScrollView>

      {/* ── Save button (pinned to bottom) ───────────────────────────────────── */}
      <View className="absolute bottom-0 left-0 right-0 px-4 py-4 bg-white border-t border-gray-100">
        <PrimaryButton
          title={isEdit ? 'Update Address' : 'Save Address'}
          loading={mutation.isPending}
          onPress={handleSave}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
