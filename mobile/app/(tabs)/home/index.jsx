import { useCallback, memo, useState } from 'react';
import {
  View, Text, ScrollView, FlatList, RefreshControl,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { formatPrice } from '../../../components/PriceText';
import BannerSlider from '../../../components/BannerSlider';
import RatingStars from '../../../components/RatingStars';
import CategoryCard, { CARD_WIDTH, CARD_HEIGHT } from '../../../components/CategoryCard';
import { addToWishlist, removeFromWishlist } from '../../../lib/api/wishlistApi';
import { addToCart, removeCartItem, getCart } from '../../../lib/api/cartApi';
import { getCategories } from '../../../lib/api/categoryApi';
import { getFeaturedProducts, getProducts } from '../../../lib/api/productApi';
import useAuthStore from '../../../store/authStore';
import useCartStore from '../../../store/cartStore';
import { showToast } from '../../../components/Toast';

// ─── Greeting ──────────────────────────────────────────────────────────────────
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function CardSkeleton() {
  return (
    <View style={{ width: 160 }} className="bg-white rounded-2xl overflow-hidden border border-gray-100">
      <View className="bg-gray-200" style={{ width: 160, height: 160 }} />
      <View className="p-2.5 gap-2">
        <View className="h-2.5 bg-gray-200 rounded-full w-14" />
        <View className="h-3.5 bg-gray-200 rounded-full" />
        <View className="h-3 bg-gray-200 rounded-full w-20" />
      </View>
    </View>
  );
}

// ─── Featured card (tall hero card) ──────────────────────────────────────────
const FeaturedCard = memo(function FeaturedCard({ product }) {
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const [inWishlist, setInWishlist] = useState(false);
  const image = product?.thumbnail || product?.images?.[0]?.url;
  const slug = product?.slug || product?.productId;
  const discountPct = product?.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : null;

  const { data: cartData } = useQuery({ queryKey: ['cart'], queryFn: getCart, staleTime: 2 * 60 * 1000 });
  const cartItems = cartData?.cart?.items || cartData?.items || [];
  const inCart = cartItems.some((item) => item.productId === product?.productId);

  const cartMutation = useMutation({
    mutationFn: () => addToCart({ productId: product?.productId, quantity: 1 }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      if (data?.itemCount !== undefined) setItemCount(data.itemCount);
      showToast('Added to cart!');
    },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const removeMutation = useMutation({
    mutationFn: () => removeCartItem(product?.productId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); showToast('Removed from cart'); },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const wishlistMutation = useMutation({
    mutationFn: () => inWishlist
      ? removeFromWishlist(product?.productId)
      : addToWishlist(product?.productId),
    onMutate: () => {
      const prev = inWishlist;
      setInWishlist((v) => !v);
      return { prev };
    },
    onSuccess: (_, __, ctx) => {
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      showToast(ctx.prev ? 'Removed from wishlist' : 'Added to wishlist!');
    },
    onError: (_, __, ctx) => {
      setInWishlist(ctx.prev);
      showToast('Could not update wishlist', 'error');
    },
  });

  return (
    <TouchableOpacity
      onPress={() => router.push(`/product/${slug}`)}
      activeOpacity={0.93}
      style={{ width: 190 }}
      className="bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100"
    >
      <View className="relative bg-gray-100" style={{ height: 220 }}>
        {image ? (
          <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
        ) : (
          <View className="flex-1 items-center justify-center">
            <MaterialIcons name="shopping-bag" size={56} color="#D1D5DB" />
          </View>
        )}
        {discountPct ? (
          <View className="absolute top-3 left-3 bg-black px-2.5 py-1 rounded-full">
            <Text className="text-white text-xs font-bold">{discountPct}% OFF</Text>
          </View>
        ) : null}
        <TouchableOpacity
          onPress={() => wishlistMutation.mutate()}
          disabled={wishlistMutation.isPending}
          className="absolute top-3 right-3 w-9 h-9 bg-white rounded-full items-center justify-center shadow-sm"
          activeOpacity={0.8}
        >
          <MaterialIcons
            name={inWishlist ? 'favorite' : 'favorite-border'}
            size={17}
            color={inWishlist ? '#EF4444' : '#9CA3AF'}
          />
        </TouchableOpacity>
        {product?.stock === 0 && (
          <View className="absolute inset-0 bg-black/40 items-center justify-center">
            <Text className="text-white font-bold text-sm bg-black/60 px-3 py-1 rounded-full">Out of Stock</Text>
          </View>
        )}
      </View>
      <View className="p-3 gap-1.5">
        {product?.brand ? (
          <Text className="text-gray-400 text-xs font-medium uppercase tracking-wide" numberOfLines={1}>{product.brand}</Text>
        ) : null}
        <Text className="text-gray-900 font-semibold text-sm leading-snug" numberOfLines={2}>{product?.name}</Text>
        {product?.avgRating > 0 ? (
          <View className="flex-row items-center gap-1">
            <RatingStars rating={product.avgRating} size={11} />
            <Text className="text-gray-400 text-xs">({product.ratingCount || 0})</Text>
          </View>
        ) : null}
        <View className="flex-row items-center justify-between mt-0.5">
          <View>
            <Text className="text-gray-900 font-bold text-base">{formatPrice(product?.price)}</Text>
            {product?.compareAtPrice > product?.price ? (
              <Text className="text-gray-400 line-through text-xs">{formatPrice(product?.compareAtPrice)}</Text>
            ) : null}
          </View>
          <TouchableOpacity
            onPress={() => inCart ? removeMutation.mutate() : cartMutation.mutate()}
            disabled={cartMutation.isPending || removeMutation.isPending || product?.stock === 0}
            className={`w-9 h-9 rounded-full items-center justify-center ${
              product?.stock === 0 ? 'bg-gray-200' : inCart ? 'bg-red-500' : 'bg-black'
            }`}
            activeOpacity={0.8}
          >
            {(cartMutation.isPending || removeMutation.isPending)
              ? <ActivityIndicator size="small" color="#fff" />
              : <MaterialIcons
                  name={product?.stock === 0 ? 'add-shopping-cart' : inCart ? 'remove-shopping-cart' : 'add-shopping-cart'}
                  size={16}
                  color={product?.stock === 0 ? '#9CA3AF' : '#fff'}
                />}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
});

// ─── Compact category product card ────────────────────────────────────────────
const CategoryProductCard = memo(function CategoryProductCard({ product }) {
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const [inWishlist, setInWishlist] = useState(false);
  const image = product?.thumbnail || product?.images?.[0]?.url;
  const slug = product?.slug || product?.productId;
  const discountPct = product?.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : null;

  const { data: cartData } = useQuery({ queryKey: ['cart'], queryFn: getCart, staleTime: 2 * 60 * 1000 });
  const cartItems = cartData?.cart?.items || cartData?.items || [];
  const inCart = cartItems.some((item) => item.productId === product?.productId);

  const cartMutation = useMutation({
    mutationFn: () => addToCart({ productId: product?.productId, quantity: 1 }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      if (data?.itemCount !== undefined) setItemCount(data.itemCount);
      showToast('Added to cart!');
    },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const removeMutation = useMutation({
    mutationFn: () => removeCartItem(product?.productId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); showToast('Removed from cart'); },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const wishlistMutation = useMutation({
    mutationFn: () => inWishlist
      ? removeFromWishlist(product?.productId)
      : addToWishlist(product?.productId),
    onMutate: () => {
      const prev = inWishlist;
      setInWishlist((v) => !v);
      return { prev };
    },
    onSuccess: (_, __, ctx) => {
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      showToast(ctx.prev ? 'Removed from wishlist' : 'Added to wishlist!');
    },
    onError: (_, __, ctx) => {
      setInWishlist(ctx.prev);
      showToast('Could not update wishlist', 'error');
    },
  });

  return (
    <TouchableOpacity
      onPress={() => router.push(`/product/${slug}`)}
      activeOpacity={0.92}
      style={{ width: 160 }}
      className="bg-white rounded-2xl overflow-hidden border border-gray-100"
    >
      <View className="relative bg-gray-100" style={{ width: 160, height: 160 }}>
        {image ? (
          <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
        ) : (
          <View className="flex-1 items-center justify-center">
            <MaterialIcons name="shopping-bag" size={36} color="#D1D5DB" />
          </View>
        )}
        {discountPct ? (
          <View className="absolute top-2 left-2 bg-black px-1.5 py-0.5 rounded-full">
            <Text className="text-white text-xs font-bold">{discountPct}%</Text>
          </View>
        ) : null}
        {/* Wishlist button */}
        <TouchableOpacity
          onPress={() => wishlistMutation.mutate()}
          disabled={wishlistMutation.isPending}
          className="absolute top-2 right-2 w-7 h-7 bg-white rounded-full items-center justify-center shadow-sm"
          activeOpacity={0.8}
        >
          <MaterialIcons
            name={inWishlist ? 'favorite' : 'favorite-border'}
            size={14}
            color={inWishlist ? '#EF4444' : '#9CA3AF'}
          />
        </TouchableOpacity>
        {product?.stock === 0 && (
          <View className="absolute inset-0 bg-black/30 items-center justify-center">
            <Text className="text-white text-xs font-semibold bg-black/50 px-2 py-0.5 rounded-full">Out of Stock</Text>
          </View>
        )}
      </View>
      <View className="p-2.5">
        {product?.brand ? (
          <Text className="text-gray-400 text-xs" numberOfLines={1}>{product.brand}</Text>
        ) : null}
        <Text className="text-gray-900 font-semibold text-xs leading-tight mt-0.5" numberOfLines={2}>{product?.name}</Text>
        {product?.avgRating > 0 ? (
          <View className="flex-row items-center gap-0.5 mt-1">
            <RatingStars rating={product.avgRating} size={9} />
            <Text className="text-gray-400 text-xs">({product.ratingCount || 0})</Text>
          </View>
        ) : null}
        <View className="flex-row items-center justify-between mt-1.5">
          <View>
            <Text className="text-gray-900 font-bold text-sm">{formatPrice(product?.price)}</Text>
            {product?.compareAtPrice > product?.price ? (
              <Text className="text-gray-400 line-through text-xs">{formatPrice(product?.compareAtPrice)}</Text>
            ) : null}
          </View>
          <TouchableOpacity
            onPress={() => inCart ? removeMutation.mutate() : cartMutation.mutate()}
            disabled={cartMutation.isPending || removeMutation.isPending || product?.stock === 0}
            className={`w-7 h-7 rounded-full items-center justify-center ${
              product?.stock === 0 ? 'bg-gray-100' : inCart ? 'bg-red-500' : 'bg-black'
            }`}
            activeOpacity={0.8}
          >
            {(cartMutation.isPending || removeMutation.isPending)
              ? <ActivityIndicator size="small" color="#fff" />
              : <MaterialIcons
                  name={inCart ? 'remove' : 'add'}
                  size={14}
                  color={product?.stock === 0 ? '#9CA3AF' : '#fff'}
                />}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
});

// ─── Per-category section ─────────────────────────────────────────────────────
const CategorySection = memo(function CategorySection({ category }) {
  const { data, isLoading } = useQuery({
    queryKey: ['home-products', category.categoryId],
    queryFn: () => getProducts({ category: category.categoryId, sort: '-avgRating', limit: 6 }),
    staleTime: 5 * 60 * 1000,
  });

  const products = data?.items || [];

  // Don't render the section at all once loaded with zero products
  if (!isLoading && products.length === 0) return null;

  return (
    <View className="mt-7">
      {/* Section header */}
      <View className="px-4 mb-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5 flex-1">
          {category.image ? (
            <Image
              source={{ uri: category.image }}
              style={{ width: 34, height: 34, borderRadius: 10 }}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : (
            <View className="w-8 h-8 rounded-xl bg-gray-200 items-center justify-center">
              <MaterialIcons name="category" size={16} color="#9CA3AF" />
            </View>
          )}
          <Text className="text-gray-900 font-bold text-base flex-1" numberOfLines={1}>{category.name}</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push({
            pathname: '/category/[categoryId]',
            params: { categoryId: category.categoryId, name: category.name, image: category.image || '' },
          })}
          className="flex-row items-center"
          activeOpacity={0.6}
        >
          <Text className="text-gray-500 text-sm">View All</Text>
          <MaterialIcons name="chevron-right" size={18} color="#6B7280" />
        </TouchableOpacity>
      </View>

      {/* Product row */}
      {isLoading ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {[1, 2, 3].map((k) => <CardSkeleton key={k} />)}
        </ScrollView>
      ) : (
        <FlatList
          data={products}
          horizontal
          keyExtractor={(p) => p.productId || p._id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
          renderItem={({ item }) => <CategoryProductCard product={item} />}
        />
      )}
    </View>
  );
});

// ─── Home screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const { data: categoriesData, refetch: refetchCats } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 10 * 60 * 1000,
  });

  const { data: featured, refetch: refetchFeatured, isLoading: featLoading } = useQuery({
    queryKey: ['featured'],
    queryFn: getFeaturedProducts,
    staleTime: 5 * 60 * 1000,
  });

  // Root categories only (parent === null), active only
  const allCategories = categoriesData?.categories || [];
  const rootCategories = allCategories.filter((c) => !c.parent && c.isActive);
  const featuredProducts = featured?.products || [];

  const onRefresh = useCallback(async () => {
    await Promise.all([
      refetchFeatured(),
      refetchCats(),
      qc.invalidateQueries({ queryKey: ['home-products'] }),
    ]);
  }, [refetchFeatured, refetchCats, qc]);

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} tintColor="#000" />}
    >
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={{ paddingTop: insets.top + 12 }} className="px-4 pb-4 bg-white">
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-gray-400 text-sm">{greeting()},</Text>
            <Text className="text-gray-900 font-bold text-xl">{user?.name?.split(' ')[0] || 'Shopper'}</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/profile/wishlist')}
            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
          >
            <MaterialIcons name="favorite-border" size={22} color="#374151" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => router.push('/search')} activeOpacity={0.8}>
          <View className="flex-row items-center bg-gray-100 rounded-2xl px-4 py-3 gap-3">
            <MaterialIcons name="search" size={18} color="#9CA3AF" />
            <Text className="text-gray-400 text-sm flex-1">Search products, brands...</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* ── Banner Slider ──────────────────────────────────────────────────── */}
      <BannerSlider />

      {/* ── Shop by Category ──────────────────────────────────────────────── */}
      <View style={{ marginTop: 24 }}>
        {/* Section header */}
        <View className="flex-row items-center justify-between px-4 mb-3">
          <View>
            <Text className="text-gray-900 font-bold text-base">Shop by Category</Text>
            <Text className="text-gray-400 text-xs mt-0.5">Explore our collections</Text>
          </View>
          {rootCategories.length > 0 && (
            <TouchableOpacity
              onPress={() => router.push('/categories')}
              activeOpacity={0.6}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text className="text-gray-500 text-sm font-medium">See All</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Skeleton placeholders while categories load */}
        {rootCategories.length === 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
          >
            {[1, 2, 2.5].map((k) => (
              <View
                key={k}
                style={{
                  width: CARD_WIDTH,
                  height: CARD_HEIGHT,
                  borderRadius: 20,
                  backgroundColor: '#E5E7EB',
                }}
              />
            ))}
          </ScrollView>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={CARD_WIDTH + 10}
            snapToAlignment="start"
            contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
          >
            {rootCategories.map((c) => (
              <CategoryCard
                key={c.categoryId}
                category={c}
                onPress={() => router.push({
                  pathname: '/category/[categoryId]',
                  params: { categoryId: c.categoryId, name: c.name, image: c.image || '' },
                })}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* ── Featured Products ──────────────────────────────────────────────── */}
      {featLoading ? (
        <View className="mt-6 px-4">
          <View className="h-5 bg-gray-200 rounded-full w-40 mb-4" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
            {[1, 2, 3].map((k) => (
              <View key={k} style={{ width: 190 }} className="bg-white rounded-3xl overflow-hidden border border-gray-100">
                <View className="bg-gray-200" style={{ height: 220 }} />
                <View className="p-3 gap-2">
                  <View className="h-3 bg-gray-200 rounded-full w-16" />
                  <View className="h-4 bg-gray-200 rounded-full" />
                  <View className="h-5 bg-gray-200 rounded-full w-20" />
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : featuredProducts.length > 0 ? (
        <View className="mt-6">
          <View className="px-4 mb-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <MaterialIcons name="star" size={16} color="#111827" />
              <Text className="text-gray-900 font-bold text-base">Featured Products</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/featured')}
              activeOpacity={0.6}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text className="text-gray-500 text-sm font-medium">See All</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={featuredProducts.slice(0, 8)}
            keyExtractor={(p) => p.productId || p._id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
            renderItem={({ item }) => <FeaturedCard product={item} />}
          />
        </View>
      ) : null}

      {/* ── Per-category Popular Products sections ─────────────────────────── */}
      {rootCategories.map((category) => (
        <CategorySection key={category.categoryId} category={category} />
      ))}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}
