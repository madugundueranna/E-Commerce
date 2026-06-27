import { View, Text, Image, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { PrimaryButton, OutlineButton } from '../../components/Button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

const SLIDES = [
  { title: 'Discover Products', subtitle: 'Shop from thousands of curated products at the best prices.' },
  { title: 'Fast Delivery', subtitle: 'Get your orders delivered right to your doorstep, fast.' },
  { title: 'Secure Payments', subtitle: 'Pay securely with Razorpay or cash on delivery.' },
];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-white" style={{ paddingBottom: insets.bottom + 24 }}>
      <View className="flex-1 items-center justify-center px-8 gap-6">
        <View className="w-32 h-32 rounded-full bg-black items-center justify-center">
          <Text className="text-white text-4xl font-bold">S</Text>
        </View>
        <View className="gap-3 items-center">
          <Text className="text-gray-900 font-bold text-3xl text-center">ShopApp</Text>
          <Text className="text-gray-500 text-base text-center leading-6">Discover, shop, and track your orders — all in one place.</Text>
        </View>
        <View className="flex-row gap-2 mt-4">
          {SLIDES.map((_, i) => (
            <View key={i} className={`h-1.5 rounded-full ${i === 0 ? 'w-6 bg-black' : 'w-2 bg-gray-200'}`} />
          ))}
        </View>
      </View>
      <View className="px-6 gap-3">
        <PrimaryButton title="Get Started" onPress={() => router.push('/(auth)/register')} />
        <OutlineButton title="I already have an account" onPress={() => router.push('/(auth)/login')} />
        <Text onPress={() => router.push('/(auth)/language-select')} className="text-center text-gray-400 text-sm mt-1">Change Language</Text>
      </View>
    </View>
  );
}
