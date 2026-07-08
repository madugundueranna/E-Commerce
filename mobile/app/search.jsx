import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Modal, TextInput, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import SearchAutocomplete from '../components/SearchAutocomplete';
import ProductCard from '../components/ProductCard';
import { searchProducts } from '../lib/api/productApi';
import EmptyState from '../components/EmptyState';

const RECENT_KEY = 'recentSearches';

const SORT_OPTIONS = [
  { label: 'Relevance', value: '' },
  { label: 'Newest', value: '-createdAt' },
  { label: 'Price: Low to High', value: 'price' },
  { label: 'Price: High to Low', value: '-price' },
  { label: 'Top Rated', value: '-avgRating' },
  { label: 'Bestsellers', value: '-soldCount' },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [recent, setRecent] = useState([]);
  const [sort, setSort] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  // Pending (draft) filter state inside sheet
  const [draftSort, setDraftSort] = useState('');
  const [draftMin, setDraftMin] = useState('');
  const [draftMax, setDraftMax] = useState('');

  useEffect(() => { AsyncStorage.getItem(RECENT_KEY).then((v) => v && setRecent(JSON.parse(v))); }, []);

  const saveRecent = async (q) => {
    const updated = [q, ...recent.filter((r) => r !== q)].slice(0, 8);
    setRecent(updated);
    await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  };

  const handleSubmit = (override) => {
    const q = (typeof override === 'string' ? override : query).trim();
    if (q) {
      setQuery(q);
      setSubmitted(q);
      saveRecent(q);
    }
  };

  const openFilter = () => {
    setDraftSort(sort);
    setDraftMin(minPrice);
    setDraftMax(maxPrice);
    setShowFilter(true);
  };

  const applyFilter = () => {
    setSort(draftSort);
    setMinPrice(draftMin);
    setMaxPrice(draftMax);
    setShowFilter(false);
  };

  const resetFilter = () => {
    setDraftSort('');
    setDraftMin('');
    setDraftMax('');
  };

  // Count active filters for badge
  const activeFilterCount = (sort ? 1 : 0) + (minPrice || maxPrice ? 1 : 0);

  const { data, isLoading } = useQuery({
    queryKey: ['search', submitted, sort, minPrice, maxPrice],
    queryFn: () => searchProducts(submitted, {
      ...(sort && { sort }),
      ...(minPrice && { minPrice: Number(minPrice) }),
      ...(maxPrice && { maxPrice: Number(maxPrice) }),
      limit: 40,
    }),
    enabled: !!submitted,
  });
  const products = data?.items || [];

  return (
    <View className="flex-1 bg-white">
      <View style={{ paddingTop: insets.top + 16 }} className="flex-row items-center gap-2 px-4 pb-4 border-b border-gray-100">
        <View className="flex-1">
          <SearchAutocomplete
            value={query}
            onChangeText={setQuery}
            onSubmit={handleSubmit}
            autoFocus
          />
        </View>
        {/* Filter icon with badge */}
        <TouchableOpacity onPress={openFilter} className="relative w-9 h-9 rounded-full bg-gray-100 items-center justify-center">
          <MaterialIcons name="tune" size={20} color="#111827" />
          {activeFilterCount > 0 && (
            <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 items-center justify-center">
              <Text className="text-white text-xs font-bold">{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')}>
          <Text className="text-gray-500 text-sm">Cancel</Text>
        </TouchableOpacity>
      </View>

      {!submitted ? (
        <View className="px-4 pt-4">
          {recent.length > 0 && (
            <>
              <Text className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-3">Recent Searches</Text>
              {recent.map((r) => (
                <TouchableOpacity key={r} onPress={() => { setQuery(r); setSubmitted(r); }} className="flex-row items-center gap-3 py-3 border-b border-gray-100">
                  <MaterialIcons name="history" size={16} color="#9CA3AF" />
                  <Text className="text-gray-500 text-base flex-1">{r}</Text>
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>
      ) : products.length === 0 ? (
        <EmptyState icon="search" title="No results" message={`Nothing found for "${submitted}"`} />
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(p, i) => p.productId || p._id || String(i)}
          columnWrapperStyle={{ gap: 12, padding: 12 }}
          contentContainerStyle={{ gap: 0 }}
          renderItem={({ item }) => <ProductCard product={item} style={{ flex: 1 }} />}
        />
      )}

      {/* Filter Bottom Sheet Modal */}
      <Modal
        visible={showFilter}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilter(false)}
      >
        <View className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <TouchableOpacity className="flex-1" activeOpacity={1} onPress={() => setShowFilter(false)} />
          <View className="bg-white rounded-t-3xl px-5 pt-4 pb-8" style={{ paddingBottom: insets.bottom + 24 }}>
            {/* Handle bar */}
            <View className="w-10 h-1 rounded-full bg-gray-200 self-center mb-4" />
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-gray-900 font-bold text-lg">Sort & Filter</Text>
              <TouchableOpacity onPress={resetFilter}>
                <Text className="text-gray-400 text-sm font-medium">Reset</Text>
              </TouchableOpacity>
            </View>

            {/* Sort Options */}
            <Text className="text-gray-700 font-semibold text-sm mb-2">Sort By</Text>
            {SORT_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                onPress={() => setDraftSort(opt.value)}
                className="flex-row items-center py-3 border-b border-gray-50"
              >
                <View className={`w-5 h-5 rounded-full border-2 mr-3 items-center justify-center ${draftSort === opt.value ? 'border-black' : 'border-gray-300'}`}>
                  {draftSort === opt.value && <View className="w-2.5 h-2.5 rounded-full bg-black" />}
                </View>
                <Text className={`text-sm flex-1 ${draftSort === opt.value ? 'text-gray-900 font-semibold' : 'text-gray-600'}`}>{opt.label}</Text>
              </TouchableOpacity>
            ))}

            {/* Price Range */}
            <Text className="text-gray-700 font-semibold text-sm mt-4 mb-2">Price Range</Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1">Min Price</Text>
                <TextInput
                  className="border border-gray-200 rounded-xl px-3 py-3 text-gray-900 text-sm"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  value={draftMin}
                  onChangeText={setDraftMin}
                  keyboardType="number-pad"
                />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1">Max Price</Text>
                <TextInput
                  className="border border-gray-200 rounded-xl px-3 py-3 text-gray-900 text-sm"
                  placeholder="Any"
                  placeholderTextColor="#9CA3AF"
                  value={draftMax}
                  onChangeText={setDraftMax}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            {/* Apply Button */}
            <TouchableOpacity
              onPress={applyFilter}
              className="mt-6 bg-black rounded-xl py-4 items-center"
            >
              <Text className="text-white font-bold text-base">Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
