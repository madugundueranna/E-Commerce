import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProductBySlug, getProductReviews } from '../../lib/api/productApi';
import { addToCart } from '../../lib/api/cartApi';
import { addToWishlist, removeFromWishlist, checkWishlist } from '../../lib/api/wishlistApi';
import { formatPrice } from '../../components/PriceText';
import RatingStars from '../../components/RatingStars';
import { showToast } from '../../components/Toast';
import useCartStore from '../../store/cartStore';

export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const [imgIdx, setImgIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);

  const { data, isLoading } = useQuery({ queryKey: ['product', slug], queryFn: () => getProductBySlug(slug) });
  const product = data?.product || data;
  const { data: wishData } = useQuery({ queryKey: ['wishlist-check', product?.productId], queryFn: () => checkWishlist(product?.productId), enabled: !!product?.productId });
  const inWishlist = wishData?.inWishlist || false;
  const { data: reviewsData } = useQuery({ queryKey: ['reviews', product?.productId], queryFn: () => getProductReviews(product?.productId), enabled: !!product?.productId });
  const reviews = reviewsData?.reviews || [];

  const cartMutation = useMutation({
    mutationFn: () => addToCart({ productId: product.productId, quantity: 1, variantId: selectedVariant }),
    onSuccess: (d) => { if (d?.itemCount !== undefined) setItemCount(d.itemCount); qc.invalidateQueries({ queryKey: ['cart'] }); showToast('Added to cart!'); },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const wishMutation = useMutation({
    mutationFn: inWishlist ? () => removeFromWishlist(product.productId) : () => addToWishlist(product.productId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wishlist-check', product.productId] }); },
  });

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;
  if (!product) return null;

  const images = product.images || [];
  const variants = product.variants || [];
  const discountPct = product.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100) : null;

  return (
    <View className="flex-1 bg-white">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Image Gallery */}
        <View className="bg-gray-100" style={{ aspectRatio: 1 }}>
          <Image source={{ uri: images[imgIdx]?.url || images[0]?.url }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
          {/* Nav overlay */}
          <View style={{ position: 'absolute', top: insets.top + 8, left: 0, right: 0 }} className="flex-row justify-between px-4">
            <TouchableOpacity onPress={() => router.back()} className="w-9 h-9 rounded-full bg-white/90 items-center justify-center">
              <Ionicons name="chevron-back" size={20} color="#111827" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => wishMutation.mutate()} className="w-9 h-9 rounded-full bg-white/90 items-center justify-center">
              <Ionicons name={inWishlist ? 'heart' : 'heart-outline'} size={20} color={inWishlist ? '#EF4444' : '#111827'} />
            </TouchableOpacity>
          </View>
          {/* Thumbnail strip */}
          {images.length > 1 && (
            <ScrollView horizontal className="absolute bottom-3 left-3 right-3" showsHorizontalScrollIndicator={false}>
              {images.map((img, i) => (
                <TouchableOpacity key={i} onPress={() => setImgIdx(i)} style={{ marginRight: 8, borderWidth: 2, borderColor: imgIdx === i ? '#000' : 'transparent', borderRadius: 10, overflow: 'hidden' }}>
                  <Image source={{ uri: img.url }} style={{ width: 52, height: 52 }} contentFit="cover" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View className="px-4 pt-5 gap-3">
          {product.brand && <Text className="text-gray-400 text-sm">{product.brand}</Text>}
          <Text className="text-gray-900 font-bold text-xl">{product.name}</Text>
          <View className="flex-row items-center gap-2">
            <RatingStars rating={product.rating} size={16} />
            <Text className="text-gray-400 text-sm">({product.reviewCount || 0})</Text>
          </View>
          <View className="flex-row items-baseline gap-3">
            <Text className="text-2xl font-bold text-gray-900">{formatPrice(product.price)}</Text>
            {product.compareAtPrice > product.price && (
              <Text className="text-gray-400 line-through text-base">{formatPrice(product.compareAtPrice)}</Text>
            )}
            {discountPct && <View className="bg-black px-2 py-0.5 rounded-full"><Text className="text-white text-xs font-bold">{discountPct}% off</Text></View>}
          </View>

          {/* Variants */}
          {variants.length > 0 && (
            <View className="gap-2">
              <Text className="text-gray-700 font-semibold text-sm">Variants</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {variants.map((v) => (
                  <TouchableOpacity key={v._id} onPress={() => setSelectedVariant(v._id)} className={`px-4 py-2 rounded-full mr-2 border ${selectedVariant === v._id ? 'bg-black border-black' : 'bg-white border-gray-200'}`}>
                    <Text className={selectedVariant === v._id ? 'text-white font-medium text-sm' : 'text-gray-700 text-sm'}>{v.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View className="h-px bg-gray-100" />
          <Text className="text-gray-700 font-semibold text-sm">Description</Text>
          <Text className="text-gray-500 text-sm leading-6">{product.description}</Text>

          {/* Reviews */}
          {reviews.length > 0 && (
            <View className="gap-3">
              <View className="h-px bg-gray-100" />
              <Text className="text-gray-700 font-semibold text-sm">Reviews ({reviews.length})</Text>
              {reviews.slice(0, 3).map((r) => (
                <View key={r._id} className="bg-gray-50 rounded-xl p-3 gap-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-semibold text-gray-900 text-sm">{r.user?.name || 'User'}</Text>
                    <RatingStars rating={r.rating} size={13} />
                  </View>
                  {r.comment && <Text className="text-gray-500 text-sm">{r.comment}</Text>}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 16 }} className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-white border-t border-gray-100 flex-row gap-3">
        <TouchableOpacity onPress={() => wishMutation.mutate()} className="w-12 h-12 rounded-xl border border-gray-200 items-center justify-center">
          <Ionicons name={inWishlist ? 'heart' : 'heart-outline'} size={22} color={inWishlist ? '#EF4444' : '#111827'} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => cartMutation.mutate()} disabled={cartMutation.isPending || product.stock === 0} className={`flex-1 rounded-xl py-3 items-center ${product.stock === 0 ? 'bg-gray-200' : 'bg-black'}`}>
          {cartMutation.isPending ? <ActivityIndicator color="#fff" /> : <Text className={`font-bold text-base ${product.stock === 0 ? 'text-gray-400' : 'text-white'}`}>{product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}
