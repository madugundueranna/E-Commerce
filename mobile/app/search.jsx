import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import SearchBar from '../components/SearchBar';
import ProductCard from '../components/ProductCard';
import { searchProducts } from '../lib/api/productApi';
import EmptyState from '../components/EmptyState';

const RECENT_KEY = 'recentSearches';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [recent, setRecent] = useState([]);

  useEffect(() => { AsyncStorage.getItem(RECENT_KEY).then((v) => v && setRecent(JSON.parse(v))); }, []);

  const saveRecent = async (q) => {
    const updated = [q, ...recent.filter((r) => r !== q)].slice(0, 8);
    setRecent(updated);
    await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  };

  const handleSubmit = () => { if (query.trim()) { setSubmitted(query.trim()); saveRecent(query.trim()); } };

  const { data, isLoading } = useQuery({ queryKey: ['search', submitted], queryFn: () => searchProducts(submitted), enabled: !!submitted });
  const products = data?.items || [];

  return (
    <View className="flex-1 bg-white">
      <View style={{ paddingTop: insets.top + 16 }} className="flex-row items-center gap-3 px-4 pb-4 border-b border-gray-100">
        <View className="flex-1">
          <SearchBar value={query} onChangeText={setQuery} onSubmit={handleSubmit} />
        </View>
        <TouchableOpacity onPress={() => router.back()}><Text className="text-gray-500 text-sm">Cancel</Text></TouchableOpacity>
      </View>
      {!submitted ? (
        <View className="px-4 pt-4">
          {recent.length > 0 && (
            <>
              <Text className="text-gray-400 text-xs font-medium uppercase tracking-wider mb-3">Recent Searches</Text>
              {recent.map((r) => (
                <TouchableOpacity key={r} onPress={() => { setQuery(r); setSubmitted(r); }} className="flex-row items-center gap-3 py-3 border-b border-gray-100">
                  <Text className="text-gray-500 text-base flex-1">{r}</Text>
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>
      ) : products.length === 0 ? (
        <EmptyState icon="search-outline" title="No results" message={`Nothing found for "${submitted}"`} />
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(p) => p.productId}
          columnWrapperStyle={{ gap: 12, padding: 12 }}
          contentContainerStyle={{ gap: 0 }}
          renderItem={({ item }) => <ProductCard product={item} style={{ flex: 1 }} />}
        />
      )}
    </View>
  );
}
