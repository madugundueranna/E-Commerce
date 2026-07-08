import { useState, useCallback } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Header from '../../components/Header';
import ProductCard from '../../components/ProductCard';
import EmptyState from '../../components/EmptyState';
import { router } from 'expo-router';
import { getWishlist } from '../../lib/api/wishlistApi';

export default function WishlistScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const { data, isLoading, refetch } = useQuery({ queryKey: ['wishlist'], queryFn: getWishlist });
  const items = data?.wishlist || data?.items || [];
  const onRefresh = useCallback(async () => { setRefreshing(true); await refetch(); setRefreshing(false); }, []);

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;

  return (
    <View className="flex-1 bg-gray-50">
      <Header title="Wishlist" />
      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(i) => i.wishlistId || i.product?.productId || String(i.wishlistId)}
        columnWrapperStyle={{ gap: 12, padding: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => <ProductCard product={item.product || item} inWishlist={true} onWishlistChange={refetch} style={{ flex: 1 }} />}
        ListEmptyComponent={<EmptyState icon="favorite-border" title="Your wishlist is empty" message="Save products you love" cta="Start Shopping" onCta={() => router.push('/(tabs)/home')} />}
      />
    </View>
  );
}
