import { View, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { PrimaryButton, OutlineButton } from '../components/Button';

export default function OrderSuccessScreen() {
  const insets = useSafeAreaInsets();
  const { orderId } = useLocalSearchParams();
  return (
    <View className="flex-1 bg-white items-center justify-center px-8" style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 24 }}>
      <View className="w-24 h-24 rounded-full bg-green-50 items-center justify-center mb-6">
        <MaterialIcons name="check-circle" size={56} color="#22C55E" />
      </View>
      <Text className="text-gray-900 font-bold text-2xl text-center mb-2">Order Placed!</Text>
      <Text className="text-gray-500 text-center mb-2">Your order has been placed successfully.</Text>
      {orderId && <Text className="text-gray-400 text-xs mb-8">Order ID: {orderId}</Text>}
      <View className="w-full gap-3">
        <PrimaryButton title="Track Order" onPress={() => router.replace({ pathname: '/order-detail', params: { orderId } })} />
        <OutlineButton title="Continue Shopping" onPress={() => router.replace('/(tabs)/home')} />
      </View>
    </View>
  );
}
