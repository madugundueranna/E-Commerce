import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { getMe, uploadAvatar } from '../../../lib/api/userApi';
import { logout } from '../../../lib/api/authApi';
import useAuthStore from '../../../store/authStore';
import { getAccessToken } from '../../../lib/storage';
import { showToast } from '../../../components/Toast';

function MenuItem({ icon, label, onPress, danger }) {
  return (
    <TouchableOpacity onPress={onPress} className="flex-row items-center px-4 py-4 border-b border-gray-100 bg-white" activeOpacity={0.7}>
      <View className={`w-9 h-9 rounded-full items-center justify-center mr-3 ${danger ? 'bg-red-50' : 'bg-gray-100'}`}>
        <Ionicons name={icon} size={18} color={danger ? '#EF4444' : '#374151'} />
      </View>
      <Text className={`flex-1 font-medium text-base ${danger ? 'text-red-500' : 'text-gray-800'}`}>{label}</Text>
      {!danger && <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { logout: storeLogout, user } = useAuthStore();
  const { data, isLoading, refetch } = useQuery({ queryKey: ['me'], queryFn: getMe });
  const profile = data?.user || data || user;

  const avatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: () => { showToast('Avatar updated!'); refetch(); },
    onError: () => showToast('Upload failed', 'error'),
  });

  const handleAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8, allowsEditing: true, aspect: [1, 1] });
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
        try { const t = await getAccessToken(); await logout({ refreshToken: t }); } catch {}
        await storeLogout();
        router.replace('/(auth)/login');
      }},
    ]);
  };

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;

  return (
    <ScrollView className="flex-1 bg-gray-50" showsVerticalScrollIndicator={false}>
      <View style={{ paddingTop: insets.top + 16 }} className="bg-white px-4 pb-6 items-center border-b border-gray-100">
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
            <Ionicons name="camera" size={12} color="#fff" />
          </View>
        </TouchableOpacity>
        <Text className="text-gray-900 font-bold text-xl mt-3">{profile?.name}</Text>
        <Text className="text-gray-400 text-sm">{profile?.email}</Text>
        {profile?.phone && <Text className="text-gray-400 text-sm">{profile.phone}</Text>}
      </View>
      <View className="mt-4">
        <Text className="text-gray-400 text-xs font-medium px-4 pb-2 uppercase tracking-wider">Shopping</Text>
        <MenuItem icon="bag-outline" label="My Orders" onPress={() => router.push('/profile/orders')} />
        <MenuItem icon="heart-outline" label="Wishlist" onPress={() => router.push('/profile/wishlist')} />
        <MenuItem icon="location-outline" label="Saved Addresses" onPress={() => router.push('/profile/addresses')} />
      </View>
      <View className="mt-4">
        <Text className="text-gray-400 text-xs font-medium px-4 pb-2 uppercase tracking-wider">Account</Text>
        <MenuItem icon="person-outline" label="Edit Profile" onPress={() => router.push('/profile/edit-profile')} />
        <MenuItem icon="lock-closed-outline" label="Change Password" onPress={() => router.push('/profile/change-password')} />
      </View>
      <View className="mt-4 mb-8">
        <MenuItem icon="log-out-outline" label="Sign Out" onPress={handleLogout} danger />
      </View>
    </ScrollView>
  );
}
