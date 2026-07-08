import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { getMe, uploadAvatar } from '../../../lib/api/userApi';
import { logout } from '../../../lib/api/authApi';
import { getOrders } from '../../../lib/api/orderApi';
import { getWishlist } from '../../../lib/api/wishlistApi';
import useAuthStore from '../../../store/authStore';
import { getRefreshToken } from '../../../lib/storage';
import { showToast } from '../../../components/Toast';

function MenuItem({ icon, label, onPress, danger }) {
  return (
    <TouchableOpacity onPress={onPress} className="flex-row items-center px-4 py-4 border-b border-gray-100 bg-white" activeOpacity={0.7}>
      <View className={`w-9 h-9 rounded-full items-center justify-center mr-3 ${danger ? 'bg-red-50' : 'bg-gray-100'}`}>
        <MaterialIcons name={icon} size={18} color={danger ? '#EF4444' : '#374151'} />
      </View>
      <Text className={`flex-1 font-medium text-base ${danger ? 'text-red-500' : 'text-gray-800'}`}>{label}</Text>
      {!danger && <MaterialIcons name="chevron-right" size={16} color="#D1D5DB" />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { logout: storeLogout, user } = useAuthStore();
  const { data, isLoading, refetch } = useQuery({ queryKey: ['me'], queryFn: getMe });
  const profile = data?.user || data || user;

  const { data: ordersData } = useQuery({
    queryKey: ['orders-count'],
    queryFn: () => getOrders({ limit: 1 }),
  });
  const orderCount = ordersData?.pagination?.total ?? ordersData?.orders?.length ?? 0;

  const { data: wishlistData } = useQuery({
    queryKey: ['wishlist-count'],
    queryFn: getWishlist,
  });
  const wishlistCount = wishlistData?.total ?? wishlistData?.wishlist?.length ?? (Array.isArray(wishlistData) ? wishlistData.length : 0);

  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '—';

  const avatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: () => { showToast('Avatar updated!'); refetch(); },
    onError: () => showToast('Upload failed', 'error'),
  });

  const handleAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Photo library access is required to change your avatar', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) {
      const formData = new FormData();
      formData.append('avatar', { uri: result.assets[0].uri, name: 'avatar.jpg', type: 'image/jpeg' });
      avatarMutation.mutate(formData);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        try { const t = await getRefreshToken(); await logout({ refreshToken: t }); } catch {}
        await storeLogout();
        router.replace('/(auth)/login');
      }},
    ]);
  };

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;

  return (
    <ScrollView className="flex-1 bg-gray-50" showsVerticalScrollIndicator={false}>
      <View style={{ paddingTop: insets.top + 16 }} className="bg-white px-4 pb-4 items-center border-b border-gray-100">
        <TouchableOpacity onPress={handleAvatar} className="relative">
          <View className="w-24 h-24 rounded-full bg-gray-200 overflow-hidden border-2 border-gray-100">
            {profile?.avatar ? (
              <Image source={{ uri: profile.avatar }} style={{ width: 96, height: 96 }} contentFit="cover" cachePolicy="memory-disk" />
            ) : (
              <View className="w-full h-full items-center justify-center bg-black">
                <Text className="text-white text-3xl font-bold">{profile?.name?.[0]?.toUpperCase() || '?'}</Text>
              </View>
            )}
          </View>
          <View className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-black border-2 border-white items-center justify-center">
            <MaterialIcons name="photo-camera" size={12} color="#fff" />
          </View>
        </TouchableOpacity>
        <Text className="text-gray-900 font-bold text-xl mt-3">{profile?.name}</Text>
        <Text className="text-gray-400 text-sm">{profile?.email}</Text>
        {profile?.phone && <Text className="text-gray-400 text-sm">{profile.phone}</Text>}

        {/* Stats Row */}
        <View className="flex-row mt-4 mb-2 border-t border-gray-100 pt-4 px-6 w-full">
          <View className="flex-1 items-center">
            <Text className="text-gray-900 font-bold text-xl">{orderCount}</Text>
            <Text className="text-gray-400 text-xs mt-0.5">Orders</Text>
          </View>
          <View className="w-px bg-gray-200" />
          <View className="flex-1 items-center">
            <Text className="text-gray-900 font-bold text-xl">{wishlistCount}</Text>
            <Text className="text-gray-400 text-xs mt-0.5">Wishlist</Text>
          </View>
          <View className="w-px bg-gray-200" />
          <View className="flex-1 items-center">
            <Text className="text-gray-900 font-bold text-sm">{memberSince}</Text>
            <Text className="text-gray-400 text-xs mt-0.5">Member Since</Text>
          </View>
        </View>
      </View>

      <View className="mt-4">
        <Text className="text-gray-400 text-xs font-medium px-4 pb-2 uppercase tracking-wider">Shopping</Text>
        <MenuItem icon="shopping-bag" label="My Orders" onPress={() => router.push('/profile/orders')} />
        <MenuItem icon="favorite-border" label="Wishlist" onPress={() => router.push('/profile/wishlist')} />
        <MenuItem icon="location-on" label="Saved Addresses" onPress={() => router.push('/profile/addresses')} />
      </View>
      <View className="mt-4">
        <Text className="text-gray-400 text-xs font-medium px-4 pb-2 uppercase tracking-wider">Account</Text>
        <MenuItem icon="manage-accounts" label="Edit Profile" onPress={() => router.push('/profile/edit-profile')} />
        <MenuItem icon="lock" label="Change Password" onPress={() => router.push('/profile/change-password')} />
      </View>
      <View className="mt-4 mb-8">
        <MenuItem icon="logout" label="Sign Out" onPress={handleLogout} danger />
      </View>
    </ScrollView>
  );
}
