import { useState, useCallback } from 'react';
import { View, Text, ScrollView, FlatList, RefreshControl, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import SearchBar from '../../../components/SearchBar';
import ProductCard from '../../../components/ProductCard';
import CategoryChip from '../../../components/CategoryChip';
import SectionHeader from '../../../components/SectionHeader';
import { SkeletonCard } from '../../../components/SkeletonLoader';
import { getCategories } from '../../../lib/api/categoryApi';
import { getFeaturedProducts, getProducts } from '../../../lib/api/productApi';
import useAuthStore from '../../../store/authStore';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const [activeCat, setActiveCat] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: getCategories });
  const { data: featured, refetch: refetchFeatured, isLoading: featLoading } = useQuery({ queryKey: ['featured'], queryFn: getFeaturedProducts });
  const { data: popularData, refetch: refetchPopular } = useQuery({ queryKey: ['products', 'popular'], queryFn: () => getProducts({ sort: '-soldCount', limit: 6 }) });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchFeatured(), refetchPopular()]);
    setRefreshing(false);
  }, []);

  const featuredProducts = featured?.products || [];
  const popularProducts = popularData?.items || [];

  return (
    <ScrollView className="flex-1 bg-gray-50" showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={{ paddingTop: insets.top + 16 }} className="px-4 pb-4 bg-white">
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-gray-400 text-sm">Good day,</Text>
            <Text className="text-gray-900 font-bold text-xl">{user?.name?.split(' ')[0] || 'Shopper'} 👋</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/profile/wishlist')} className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
            <Text className="text-lg">♡</Text>
          </TouchableOpacity>
        </View>
        <SearchBar onPress={() => router.push('/search')} />
      </View>

      {/* Promo Banner */}
      <View className="mx-4 mt-4 bg-black rounded-2xl p-5 overflow-hidden">
        <Text className="text-gray-400 text-sm mb-1">Limited Offer</Text>
        <Text className="text-white font-bold text-xl">Up to 40% off{'\n'}this weekend!</Text>
        <TouchableOpacity className="bg-white rounded-full px-4 py-2 self-start mt-3" onPress={() => router.push('/search')}>
          <Text className="text-black font-semibold text-sm">Shop Now</Text>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <View className="mt-5 px-4">
        <SectionHeader title="Categories" onSeeAll={() => router.push('/search')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}>
        <CategoryChip label="All" active={!activeCat} onPress={() => setActiveCat(null)} />
        {(categories?.categories || []).map((c) => (
          <CategoryChip key={c._id} label={c.name} active={activeCat === c._id} onPress={() => setActiveCat(c._id)} />
        ))}
      </ScrollView>

      {/* Featured */}
      <View className="mt-5 px-4">
        <SectionHeader title="Featured Products" onSeeAll={() => router.push('/search')} />
      </View>
      {featLoading ? (
        <View className="px-4 flex-row gap-3">
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={featuredProducts.slice(0, 6)}
          keyExtractor={(p) => p.productId}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => <ProductCard product={item} style={{ width: 160 }} />}
        />
      )}

      {/* Popular */}
      <View className="mt-5 px-4">
        <SectionHeader title="Popular Products" onSeeAll={() => router.push('/search')} />
        <View className="flex-row flex-wrap gap-3">
          {popularProducts.slice(0, 4).map((p) => (
            <View key={p.productId} style={{ width: '47%' }}>
              <ProductCard product={p} />
            </View>
          ))}
        </View>
      </View>
      <View className="h-6" />
    </ScrollView>
  );
}
