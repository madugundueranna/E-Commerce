import { View, FlatList, TouchableOpacity, Text, ActivityIndicator } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import Header from '../../components/Header';
import AddressCard from '../../components/AddressCard';
import EmptyState from '../../components/EmptyState';
import { getAddresses, deleteAddress, setDefaultAddress } from '../../lib/api/addressApi';
import { showToast } from '../../components/Toast';

export default function AddressesScreen() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['addresses'], queryFn: getAddresses });
  const addresses = data?.addresses || data || [];
  const invalidate = () => qc.invalidateQueries({ queryKey: ['addresses'] });
  const deleteMutation = useMutation({ mutationFn: deleteAddress, onSuccess: invalidate, onError: () => showToast('Cannot delete', 'error') });
  const defaultMutation = useMutation({ mutationFn: setDefaultAddress, onSuccess: invalidate });

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;

  return (
    <View className="flex-1 bg-gray-50">
      <Header title="Saved Addresses" rightIcon="add" onRightPress={() => router.push('/profile/add-address')} />
      <FlatList
        data={addresses}
        keyExtractor={(a) => a.addressId}
        contentContainerStyle={{ padding: 16, gap: 0 }}
        renderItem={({ item }) => (
          <AddressCard address={item} selected={item.isDefault} onSelect={() => defaultMutation.mutate(item.addressId)} onEdit={() => router.push({ pathname: '/profile/add-address', params: { addressId: item.addressId } })} />
        )}
        ListEmptyComponent={<EmptyState icon="location-on" title="No saved addresses" message="Add an address for faster checkout" cta="Add Address" onCta={() => router.push('/profile/add-address')} />}
        ListFooterComponent={() => (
          <TouchableOpacity onPress={() => router.push('/profile/add-address')} className="flex-row items-center justify-center gap-2 border border-dashed border-gray-300 rounded-2xl py-4 mt-3">
            <MaterialIcons name="add-circle-outline" size={20} color="#9CA3AF" />
            <Text className="text-gray-500 text-sm">Add New Address</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
