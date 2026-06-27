import { View, Text, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { formatPrice } from './PriceText';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { addToWishlist, removeFromWishlist } from '../lib/api/wishlistApi';
import { addToCart } from '../lib/api/cartApi';
import useCartStore from '../store/cartStore';
import { showToast } from './Toast';

export default function ProductCard({ product, inWishlist = false, onWishlistChange, style }) {
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const image = product?.images?.[0]?.url || product?.image;
  const slug = product?.slug || product?._id || product?.productId;

  const wishMutation = useMutation({
    mutationFn: inWishlist ? () => removeFromWishlist(product?.productId || product?._id) : () => addToWishlist(product?.productId || product?._id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wishlist'] }); onWishlistChange?.(); },
  });

  const cartMutation = useMutation({
    mutationFn: () => addToCart({ productId: product?.productId || product?._id, quantity: 1 }),
    onSuccess: (data) => { qc.invalidateQueries({ queryKey: ['cart'] }); if (data?.itemCount) setItemCount(data.itemCount); showToast('Added to cart'); },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const discountPct = product?.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100) : null;

  return (
    <TouchableOpacity onPress={() => router.push(`/product/${slug}`)} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100" style={[{ flex: 1 }, style]} activeOpacity={0.9}>
      <View className="relative">
        <View className="bg-gray-100" style={{ aspectRatio: 1 }}>
          <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
        </View>
        {discountPct ? (
          <View className="absolute top-2 left-2 bg-black px-2 py-0.5 rounded-full">
            <Text className="text-white text-xs font-bold">{discountPct}%</Text>
          </View>
        ) : null}
        <TouchableOpacity onPress={() => wishMutation.mutate()} className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full items-center justify-center shadow-sm">
          <Ionicons name={inWishlist ? 'heart' : 'heart-outline'} size={16} color={inWishlist ? '#EF4444' : '#9CA3AF'} />
        </TouchableOpacity>
      </View>
      <View className="p-3 gap-1">
        <Text className="text-gray-400 text-xs" numberOfLines={1}>{product?.brand}</Text>
        <Text className="text-gray-900 font-semibold text-sm" numberOfLines={2}>{product?.name}</Text>
        <View className="flex-row items-center justify-between mt-1">
          <View>
            <Text className="text-gray-900 font-bold text-base">{formatPrice(product?.price)}</Text>
            {product?.compareAtPrice > product?.price && (
              <Text className="text-gray-400 line-through text-xs">{formatPrice(product?.compareAtPrice)}</Text>
            )}
          </View>
          <TouchableOpacity onPress={() => cartMutation.mutate()} className="w-8 h-8 bg-black rounded-full items-center justify-center">
            <Ionicons name="add" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}
