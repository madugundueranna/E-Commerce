import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { formatPrice } from './PriceText';
import RatingStars from './RatingStars';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addToWishlist, removeFromWishlist } from '../lib/api/wishlistApi';
import { addToCart, removeCartItem, getCart } from '../lib/api/cartApi';
import useCartStore from '../store/cartStore';
import { showToast } from './Toast';

export default function ProductCard({ product, inWishlist = false, onWishlistChange, style }) {
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const image = product?.thumbnail || product?.images?.[0]?.url || product?.image;
  const slug = product?.slug || product?.productId || product?._id;

  const discountPct = product?.compareAtPrice && product.compareAtPrice > product.price
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : null;

  // Subscribe to cart cache — shared across all ProductCards, no extra network call
  const { data: cartData } = useQuery({ queryKey: ['cart'], queryFn: getCart, staleTime: 2 * 60 * 1000 });
  const cartItems = cartData?.cart?.items || cartData?.items || [];
  const inCart = cartItems.some((item) => item.productId === product?.productId);

  const wishMutation = useMutation({
    mutationFn: inWishlist
      ? () => removeFromWishlist(product?.productId)
      : () => addToWishlist(product?.productId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wishlist'] }); onWishlistChange?.(); },
  });

  const addMutation = useMutation({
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      showToast('Removed from cart');
    },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const isLoading = addMutation.isPending || removeMutation.isPending;
  const isOOS = product?.stock === 0;

  return (
    <TouchableOpacity
      onPress={() => router.push(`/product/${slug}`)}
      className="bg-white rounded-2xl overflow-hidden border border-gray-100"
      style={[{ flex: 1 }, style]}
      activeOpacity={0.92}
    >
      {/* Image */}
      <View className="relative bg-gray-100" style={{ aspectRatio: 1 }}>
        {image ? (
          <Image
            source={{ uri: image }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <MaterialIcons name="shopping-bag" size={40} color="#D1D5DB" />
          </View>
        )}
        {discountPct ? (
          <View className="absolute top-2 left-2 bg-black px-2 py-0.5 rounded-full">
            <Text className="text-white text-xs font-bold">{discountPct}%</Text>
          </View>
        ) : null}
        <TouchableOpacity
          onPress={() => wishMutation.mutate()}
          className="absolute top-2 right-2 w-8 h-8 bg-white rounded-full items-center justify-center"
          activeOpacity={0.8}
        >
          <MaterialIcons
            name={inWishlist ? 'favorite' : 'favorite-border'}
            size={15}
            color={inWishlist ? '#EF4444' : '#9CA3AF'}
          />
        </TouchableOpacity>
        {isOOS && (
          <View className="absolute inset-0 bg-black/30 items-center justify-center">
            <Text className="text-white text-xs font-semibold bg-black/50 px-2 py-0.5 rounded-full">
              Out of Stock
            </Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View className="p-2.5 gap-1">
        {product?.brand ? (
          <Text className="text-gray-400 text-xs" numberOfLines={1}>{product.brand}</Text>
        ) : null}
        <Text className="text-gray-900 font-semibold text-sm leading-tight" numberOfLines={2}>
          {product?.name}
        </Text>

        {product?.avgRating > 0 ? (
          <View className="flex-row items-center gap-1">
            <RatingStars rating={product.avgRating} size={10} />
            <Text className="text-gray-400 text-xs">({product.ratingCount || 0})</Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between mt-0.5">
          <View>
            <Text className="text-gray-900 font-bold text-sm">{formatPrice(product?.price)}</Text>
            {product?.compareAtPrice > product?.price ? (
              <Text className="text-gray-400 line-through text-xs">{formatPrice(product?.compareAtPrice)}</Text>
            ) : null}
          </View>

          {/* Add / Remove cart toggle button */}
          <TouchableOpacity
            onPress={() => inCart ? removeMutation.mutate() : addMutation.mutate()}
            disabled={isLoading || isOOS}
            className={`w-8 h-8 rounded-full items-center justify-center ${
              isOOS ? 'bg-gray-100' : inCart ? 'bg-red-500' : 'bg-black'
            }`}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <MaterialIcons
                name={isOOS ? 'add' : inCart ? 'remove' : 'add'}
                size={16}
                color={isOOS ? '#9CA3AF' : '#fff'}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}
