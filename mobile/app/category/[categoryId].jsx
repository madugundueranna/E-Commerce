import { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Modal } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import ProductCard from '../../components/ProductCard';
import { getProductsByCategory } from '../../lib/api/productApi';

const SORT_OPTIONS = [
  { label: 'Top Rated', value: '-avgRating' },
  { label: 'Newest', value: '-createdAt' },
  { label: 'Price: Low to High', value: 'price' },
  { label: 'Price: High to Low', value: '-price' },
  { label: 'Bestsellers', value: '-soldCount' },
];

export default function CategoryProductsScreen() {
  const { categoryId, name, image } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [sort, setSort] = useState('-avgRating');
  const [showSort, setShowSort] = useState(false);
  const [draftSort, setDraftSort] = useState('-avgRating');

  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label || 'Top Rated';

  const openSort = () => {
    setDraftSort(sort);
    setShowSort(true);
  };

  const applySort = () => {
    setSort(draftSort);
    setShowSort(false);
  };

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['cat-products', categoryId, sort],
    queryFn: ({ pageParam = 1 }) =>
      getProductsByCategory(categoryId, { page: pageParam, limit: 20, sort }),
    getNextPageParam: (last) => {
      const { page, totalPages } = last.pagination || {};
      return page < totalPages ? page + 1 : undefined;
    },
    staleTime: 3 * 60 * 1000,
  });

  const products = data?.pages.flatMap((p) => p.items || []) || [];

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
        {image ? (
          <Image
            source={{ uri: image }}
            style={{ width: 32, height: 32, borderRadius: 8 }}
            contentFit="cover"
          />
        ) : null}
        <Text className="text-gray-900 font-bold text-lg flex-1" numberOfLines={1}>
          {name || 'Products'}
        </Text>
        {/* Sort button */}
        <TouchableOpacity
          onPress={openSort}
          className="flex-row items-center gap-1 bg-gray-100 rounded-full px-3 py-1.5"
        >
          <MaterialIcons name="sort" size={16} color="#374151" />
          <Text className="text-gray-700 text-xs font-medium">{activeSortLabel}</Text>
          <MaterialIcons name="arrow-drop-down" size={16} color="#374151" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(p) => p.productId || p._id}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 12 }}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 32, gap: 12 }}
          showsVerticalScrollIndicator={false}
          onEndReached={() => hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage
              ? <ActivityIndicator color="#000" style={{ paddingVertical: 20 }} />
              : null
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-24">
              <MaterialIcons name="inventory-2" size={60} color="#D1D5DB" />
              <Text className="text-gray-400 mt-3 text-base">No products in this category</Text>
            </View>
          }
          renderItem={({ item }) => <ProductCard product={item} style={{ flex: 1 }} />}
        />
      )}

      {/* Sort Bottom Sheet Modal */}
      <Modal
        visible={showSort}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSort(false)}
      >
        <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <TouchableOpacity className="flex-1" activeOpacity={1} onPress={() => setShowSort(false)} />
          <View className="bg-white rounded-t-3xl px-5 pt-4" style={{ paddingBottom: insets.bottom + 24 }}>
            {/* Handle bar */}
            <View className="w-10 h-1 rounded-full bg-gray-200 self-center mb-4" />
            <Text className="text-gray-900 font-bold text-lg mb-3">Sort By</Text>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                onPress={() => setDraftSort(opt.value)}
                className="flex-row items-center py-3.5 border-b border-gray-50"
              >
                <View className={`w-5 h-5 rounded-full border-2 mr-3 items-center justify-center ${draftSort === opt.value ? 'border-black' : 'border-gray-300'}`}>
                  {draftSort === opt.value && <View className="w-2.5 h-2.5 rounded-full bg-black" />}
                </View>
                <Text className={`text-sm flex-1 ${draftSort === opt.value ? 'text-gray-900 font-semibold' : 'text-gray-600'}`}>{opt.label}</Text>
                {draftSort === opt.value && <MaterialIcons name="check" size={18} color="#111827" />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={applySort}
              className="mt-5 bg-black rounded-xl py-4 items-center"
            >
              <Text className="text-white font-bold text-base">Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
