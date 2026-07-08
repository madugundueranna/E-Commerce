import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import ProductCard from '../components/ProductCard';
import { getFeaturedProducts } from '../lib/api/productApi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GAP = 12;
const H_PAD = 12;
const CARD_WIDTH = (SCREEN_WIDTH - H_PAD * 2 - GAP) / 2;

export default function FeaturedProductsScreen() {
  const insets = useSafeAreaInsets();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['featured'],
    queryFn: getFeaturedProducts,
    staleTime: 5 * 60 * 1000,
  });

  const products = data?.products || [];

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View
        style={{ paddingTop: insets.top + 8 }}
        className="bg-white px-4 pb-4 border-b border-gray-100 flex-row items-center gap-3"
      >
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')}
          className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
        >
          <MaterialIcons name="arrow-back" size={20} color="#111827" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-gray-900 font-bold text-lg">Featured Products</Text>
          {products.length > 0 && (
            <Text className="text-gray-400 text-xs mt-0.5">{products.length} products</Text>
          )}
        </View>
        <MaterialIcons name="star" size={20} color="#F59E0B" />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <MaterialIcons name="wifi-off" size={56} color="#D1D5DB" />
          <Text className="text-gray-900 font-bold text-lg mt-4 text-center">Failed to load</Text>
          <Text className="text-gray-400 text-sm text-center mt-1">Check your connection and try again.</Text>
          <TouchableOpacity
            onPress={() => refetch()}
            className="mt-5 bg-black rounded-xl px-6 py-3"
          >
            <Text className="text-white font-bold">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : products.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <MaterialIcons name="star-border" size={56} color="#D1D5DB" />
          <Text className="text-gray-900 font-bold text-lg mt-4 text-center">No Featured Products</Text>
          <Text className="text-gray-400 text-sm text-center mt-1">Check back soon for curated picks.</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(p) => p.productId || p._id}
          columnWrapperStyle={{ gap: GAP, paddingHorizontal: H_PAD }}
          contentContainerStyle={{ paddingTop: GAP, paddingBottom: 32, gap: GAP }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={{ width: CARD_WIDTH }}>
              <ProductCard product={item} style={{ width: CARD_WIDTH }} />
            </View>
          )}
        />
      )}
    </View>
  );
}
