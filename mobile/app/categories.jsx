import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import CategoryCard from '../components/CategoryCard';
import { getCategories } from '../lib/api/categoryApi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GAP = 12;
const H_PAD = 16;
const COL_WIDTH = Math.floor((SCREEN_WIDTH - H_PAD * 2 - GAP) / 2);
const COL_HEIGHT = Math.round(COL_WIDTH * 1.28);

export default function AllCategoriesScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 10 * 60 * 1000,
  });

  const allCategories = data?.categories || [];
  const rootCategories = allCategories.filter((c) => !c.parent && c.isActive);

  // Chunk into rows of 2 for the grid
  const rows = [];
  for (let i = 0; i < rootCategories.length; i += 2) {
    rows.push(rootCategories.slice(i, i + 2));
  }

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
          <Text className="text-gray-900 font-bold text-lg">All Categories</Text>
          {rootCategories.length > 0 && (
            <Text className="text-gray-400 text-xs mt-0.5">{rootCategories.length} categories</Text>
          )}
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: H_PAD,
            paddingTop: 16,
            paddingBottom: 32,
            gap: GAP,
          }}
        >
          {rows.map((row) => (
            <View key={row.map((c) => c.categoryId).join('-')} style={{ flexDirection: 'row', gap: GAP }}>
              {row.map((c) => (
                <CategoryCard
                  key={c.categoryId}
                  category={c}
                  width={COL_WIDTH}
                  height={COL_HEIGHT}
                  onPress={() =>
                    router.push({
                      pathname: '/category/[categoryId]',
                      params: { categoryId: c.categoryId, name: c.name, image: c.image || '' },
                    })
                  }
                />
              ))}
              {/* Empty spacer when odd row has only one card */}
              {row.length === 1 && <View style={{ width: COL_WIDTH }} />}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
