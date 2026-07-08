import { View, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { PrimaryButton, OutlineButton } from '../../components/Button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

const FEATURES = [
  { icon: 'auto-awesome', label: 'Curated Products' },
  { icon: 'local-shipping', label: 'Fast Delivery' },
  { icon: 'security', label: 'Secure Payments' },
];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-white" style={{ paddingBottom: insets.bottom + 24 }}>
      <View className="flex-1 items-center justify-center px-8 gap-8" style={{ paddingTop: insets.top + 16 }}>
        {/* Logo with decorative rings */}
        <View className="relative items-center justify-center" style={{ width: 192, height: 192 }}>
          <View style={{ position: 'absolute', width: 192, height: 192, borderRadius: 96, borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)' }} />
          <View style={{ position: 'absolute', width: 168, height: 168, borderRadius: 84, borderWidth: 1, borderColor: 'rgba(0,0,0,0.07)' }} />
          <View className="w-36 h-36 rounded-full bg-black items-center justify-center shadow-lg">
            <MaterialIcons name="local-mall" size={64} color="#fff" />
          </View>
        </View>

        {/* App name & tagline */}
        <View className="gap-3 items-center">
          <Text className="text-gray-900 font-bold text-4xl tracking-tight">ShopApp</Text>
          <Text className="text-gray-500 text-base text-center leading-6">
            Discover, shop, and track your orders{'\n'}— all in one place.
          </Text>
        </View>

        {/* Feature pills */}
        <View className="flex-row gap-2 flex-wrap justify-center">
          {FEATURES.map(({ icon, label }) => (
            <View key={label} className="flex-row items-center gap-1.5 bg-gray-100 rounded-full px-3 py-1.5">
              <MaterialIcons name={icon} size={13} color="#374151" />
              <Text className="text-gray-700 text-xs font-medium">{label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="px-6 gap-3">
        <PrimaryButton title="Get Started" onPress={() => router.push('/(auth)/register')} />
        <OutlineButton title="I already have an account" onPress={() => router.push('/(auth)/login')} />
        <TouchableOpacity onPress={() => router.push('/(auth)/language-select')} activeOpacity={0.7}>
          <Text className="text-center text-gray-400 text-sm mt-1">Change Language</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
