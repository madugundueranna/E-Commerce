import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  ActivityIndicator,
  Share,
  Dimensions,
  RefreshControl,
  Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { formatPrice } from '../../components/PriceText';
import RatingStars from '../../components/RatingStars';
import ReviewCard from '../../components/ReviewCard';
import WriteReviewSheet from '../../components/WriteReviewSheet';
import { showToast } from '../../components/Toast';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import {
  getProductBySlug,
  getProductReviews,
  getRatingSummary,
  getRelatedProducts,
} from '../../lib/api/productApi';
import { addToCart, removeCartItem, getCart } from '../../lib/api/cartApi';

const { width: SCREEN_W } = Dimensions.get('window');
const RECENTLY_VIEWED_KEY = '@recently_viewed_products';
const REVIEW_PAGE_SIZE = 5;

// ── Helpers ────────────────────────────────────────────────────────────────
const getEstimatedDelivery = () => {
  const d = new Date();
  d.setDate(d.getDate() + 5);
  return d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
};

const saveRecentlyViewed = async (product) => {
  try {
    const stored = await AsyncStorage.getItem(RECENTLY_VIEWED_KEY);
    const current = stored ? JSON.parse(stored) : [];
    const filtered = current.filter((p) => p.productId !== product.productId);
    const entry = {
      productId: product.productId,
      name: product.name,
      thumbnail: product.thumbnail,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      avgRating: product.avgRating,
      slug: product.slug,
    };
    await AsyncStorage.setItem(
      RECENTLY_VIEWED_KEY,
      JSON.stringify([entry, ...filtered].slice(0, 10))
    );
  } catch {}
};

// ── Sub-components ─────────────────────────────────────────────────────────

const Divider = () => <View style={{ height: 8, backgroundColor: '#F9FAFB' }} />;

const RatingBar = ({ star, count, total }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Text style={{ color: '#6B7280', fontSize: 11, width: 10, textAlign: 'right' }}>{star}</Text>
      <MaterialIcons name="star" size={11} color="#FBBF24" />
      <View style={{ flex: 1, height: 6, backgroundColor: '#F3F4F6', borderRadius: 3, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 6, backgroundColor: '#FBBF24', borderRadius: 3 }} />
      </View>
      <Text style={{ color: '#9CA3AF', fontSize: 11, width: 24, textAlign: 'right' }}>{count}</Text>
    </View>
  );
};

const ProductSkeleton = () => (
  <View style={{ flex: 1, backgroundColor: '#fff' }}>
    <View style={{ aspectRatio: 1, backgroundColor: '#F3F4F6' }} />
    <View style={{ padding: 16, gap: 12 }}>
      {[0.35, 0.75, 0.55, 0.5, 0.65].map((w, i) => (
        <View key={i} style={{ height: i === 2 ? 28 : 16, backgroundColor: '#F3F4F6', borderRadius: 8, width: `${w * 100}%` }} />
      ))}
    </View>
  </View>
);

// ── Dedicated portrait carousel card ──────────────────────────────────────
const CARD_W = SCREEN_W * 0.4;

const RelatedCard = ({ item }) => {
  const img = item.thumbnail || item.images?.[0]?.url;
  const discPct =
    item.compareAtPrice > item.price
      ? Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)
      : null;

  return (
    <TouchableOpacity
      onPress={() => item.slug && router.push(`/product/${item.slug}`)}
      activeOpacity={0.88}
      style={{
        width: CARD_W,
        backgroundColor: '#fff',
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 3,
      }}
    >
      {/* Portrait image 3:4 */}
      <View style={{ width: CARD_W, height: CARD_W * (4 / 3), backgroundColor: '#F3F4F6' }}>
        {img ? (
          <Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <MaterialIcons name="shopping-bag" size={36} color="#D1D5DB" />
          </View>
        )}
        {discPct ? (
          <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: '#EF4444', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{discPct}% OFF</Text>
          </View>
        ) : null}
        {item.stock === 0 ? (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.32)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>Out of Stock</Text>
          </View>
        ) : null}
      </View>

      {/* Info */}
      <View style={{ padding: 10, gap: 3 }}>
        {item.brand ? <Text style={{ color: '#9CA3AF', fontSize: 10, fontWeight: '600' }} numberOfLines={1}>{item.brand}</Text> : null}
        <Text style={{ color: '#111827', fontSize: 12, fontWeight: '700', lineHeight: 17 }} numberOfLines={2}>{item.name}</Text>
        {item.avgRating > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 }}>
            <MaterialIcons name="star" size={11} color="#FBBF24" />
            <Text style={{ color: '#374151', fontSize: 11, fontWeight: '600' }}>{item.avgRating.toFixed(1)}</Text>
            <Text style={{ color: '#D1D5DB', fontSize: 10 }}>·</Text>
            <Text style={{ color: '#9CA3AF', fontSize: 10 }}>{item.ratingCount}</Text>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 }}>
          <Text style={{ color: '#111827', fontSize: 13, fontWeight: '900' }}>{formatPrice(item.price)}</Text>
          {item.compareAtPrice > item.price ? (
            <Text style={{ color: '#9CA3AF', fontSize: 11, textDecorationLine: 'line-through' }}>{formatPrice(item.compareAtPrice)}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── Main screen ────────────────────────────────────────────────────────────
export default function ProductDetailScreen() {
  const { slug } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const setItemCount = useCartStore((s) => s.setItemCount);
  const currentUser = useAuthStore((s) => s.user);

  // ── UI state ───────────────────────────────────────────────────────────
  const [imgIdx, setImgIdx] = useState(0);
  const [fullscreenUri, setFullscreenUri] = useState(null);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [descExpanded, setDescExpanded] = useState(false);
  const [reviewSort, setReviewSort] = useState('most_recent');
  const [reviewsVisible, setReviewsVisible] = useState(REVIEW_PAGE_SIZE);
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeAction, setActiveAction] = useState(null); // 'cart' | 'buyNow' | null

  const galleryRef = useRef(null);

  // ── Stepper animation ─────────────────────────────────────────────────
  const stepperScale = useRef(new Animated.Value(0.88)).current;
  const stepperOpacity = useRef(new Animated.Value(0)).current;

  const showStepper = useCallback(() => {
    stepperScale.setValue(0.88);
    stepperOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(stepperScale, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 220 }),
      Animated.timing(stepperOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [stepperScale, stepperOpacity]);

  const deactivate = useCallback(() => {
    Animated.parallel([
      Animated.spring(stepperScale, { toValue: 0.88, useNativeDriver: true, damping: 14 }),
      Animated.timing(stepperOpacity, { toValue: 0, duration: 130, useNativeDriver: true }),
    ]).start(() => {
      setActiveAction(null);
      setQuantity(1);
    });
  }, [stepperScale, stepperOpacity]);

  // ── Queries ────���───────────────────────────────────────────────────────
  const {
    data: productData,
    isLoading,
    refetch: refetchProduct,
  } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProductBySlug(slug),
  });
  const product = productData?.product || productData;

  const { data: summaryData } = useQuery({
    queryKey: ['rating-summary', product?.productId],
    queryFn: () => getRatingSummary(product?.productId),
    enabled: !!product?.productId,
  });

  const {
    data: reviewsData,
    isLoading: reviewsLoading,
    refetch: refetchReviews,
  } = useQuery({
    queryKey: ['reviews', product?.productId, reviewSort],
    queryFn: () =>
      getProductReviews(product?.productId, { sort: reviewSort, limit: 50 }),
    enabled: !!product?.productId,
  });
  const allReviews = reviewsData?.reviews || [];

  const { data: relatedData } = useQuery({
    queryKey: ['related', product?.productId],
    queryFn: () => getRelatedProducts(product?.productId),
    enabled: !!product?.productId,
  });
  const relatedProducts = (relatedData?.products || []).filter(
    (p) => p.productId !== product?.productId
  );

  // Save to recently viewed
  useEffect(() => {
    if (product?.productId) saveRecentlyViewed(product);
  }, [product?.productId]);

  // ── Cart state ─────────────────────────────────────────────────────────
  const { data: cartData } = useQuery({ queryKey: ['cart'], queryFn: getCart, staleTime: 2 * 60 * 1000 });
  const cartItems = cartData?.cart?.items || cartData?.items || [];
  const inCart = cartItems.some((item) => item.productId === product?.productId);

  // ── Mutations ──────────────────────────────────────────────────────────
  const cartMutation = useMutation({
    mutationFn: () =>
      addToCart({ productId: product.productId, quantity }),
    onSuccess: (d) => {
      if (d?.itemCount !== undefined) setItemCount(d.itemCount);
      qc.invalidateQueries({ queryKey: ['cart'] });
      showToast('Added to cart!');
      deactivate();
    },
    onError: (err) => showToast(err.message || 'Could not add to cart', 'error'),
  });

  const removeMutation = useMutation({
    mutationFn: () => removeCartItem(product.productId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      showToast('Removed from cart');
    },
    onError: (err) => showToast(err.message || 'Could not remove from cart', 'error'),
  });

  // ── Computed ───────────────────────────────────────────────────────────
  const images = useMemo(() => product?.images || [], [product]);
  const discountPct = useMemo(() => {
    if (product?.compareAtPrice && product.compareAtPrice > product.price)
      return Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100);
    return null;
  }, [product]);
  const savingsAmt = useMemo(
    () => (product?.compareAtPrice > product?.price ? product.compareAtPrice - product.price : 0),
    [product]
  );
  const maxQty = useMemo(() => Math.min(product?.stock || 0, 99), [product]);
  const isOutOfStock = !product?.stock || product.stock === 0;
  const isLowStock = product?.stock > 0 && product.stock <= (product.lowStockThreshold || 5);

  const myReview = useMemo(
    () => allReviews.find((r) => r.user?.userId === currentUser?.userId),
    [allReviews, currentUser]
  );

  const shownReviews = useMemo(
    () => allReviews.slice(0, reviewsVisible),
    [allReviews, reviewsVisible]
  );

  const summary = summaryData;
  const highlights = useMemo(() => {
    if (!product?.shortDescription) return [];
    return product.shortDescription
      .split(/[.\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 5);
  }, [product]);

  // ── Handlers ──────────────────────────────────────────────────────────
  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) setImgIdx(viewableItems[0].index ?? 0);
  }, []);

  const handleShare = useCallback(async () => {
    try {
      await Share.share({
        title: product.name,
        message: `Check out ${product.name} — ${formatPrice(product.price)}\n\nShop now on ShopApp!`,
      });
    } catch {}
  }, [product]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchProduct(), refetchReviews()]);
    setRefreshing(false);
  }, []);

  const activateCart = useCallback(() => {
    if (isOutOfStock) return;
    setActiveAction('cart');
    setQuantity(1);
    showStepper();
  }, [isOutOfStock, showStepper]);

  const activateBuyNow = useCallback(() => {
    if (isOutOfStock) return;
    if (!currentUser) { showToast('Please login to continue', 'error'); return; }
    setActiveAction('buyNow');
    setQuantity(1);
    showStepper();
  }, [isOutOfStock, currentUser, showStepper]);

  const confirmBuyNow = useCallback(() => {
    router.push({
      pathname: '/checkout',
      params: {
        buyNow: '1',
        productId: product.productId,
        quantity: String(quantity),
        name: product.name,
        price: String(product.price),
        image: product.thumbnail || product.images?.[0]?.url || '',
        variant: Object.keys(selectedVariants).length ? JSON.stringify(selectedVariants) : '',
        stock: String(product.stock),
      },
    });
  }, [product, quantity, selectedVariants]);


  // ── Loading state ──────────────────────────────────────────────────────
  if (isLoading) return <ProductSkeleton />;
  if (!product) return null;

  // ══════════════════════════════════════════════════════════════════════
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>

      {/* ── Full-screen image viewer ─────────────────────────────────── */}
      {fullscreenUri && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setFullscreenUri(null)}>
          <TouchableWithoutFeedback onPress={() => setFullscreenUri(null)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center' }}>
              <Image
                source={{ uri: fullscreenUri }}
                style={{ width: SCREEN_W, height: SCREEN_W * 1.15 }}
                contentFit="contain"
              />
              <TouchableOpacity
                onPress={() => setFullscreenUri(null)}
                style={{ position: 'absolute', top: insets.top + 12, right: 16 }}
                className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
              >
                <MaterialIcons name="close" size={22} color="#fff" />
              </TouchableOpacity>
              <Text style={{ position: 'absolute', bottom: insets.bottom + 24, color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>
                Tap anywhere to close
              </Text>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000" />}
      >
        {/* ════════════════════════════════════════════════════════════════
            1. IMAGE GALLERY
        ════════════════════════════════════════════════════════════════ */}
        <View>
          {images.length > 0 ? (
            <>
              <FlatList
                ref={galleryRef}
                data={images}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
                keyExtractor={(_, i) => String(i)}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => setFullscreenUri(item.url)}
                    activeOpacity={0.95}
                  >
                    <Image
                      source={{ uri: item.url }}
                      style={{ width: SCREEN_W, height: SCREEN_W }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  </TouchableOpacity>
                )}
              />

              {/* Pagination dots */}
              {images.length > 1 && (
                <View
                  style={{ position: 'absolute', bottom: 12, left: 0, right: 0 }}
                  className="flex-row justify-center items-center gap-1.5"
                >
                  {images.map((_, i) => (
                    <View
                      key={i}
                      style={{
                        height: 6,
                        width: i === imgIdx ? 18 : 6,
                        borderRadius: 3,
                        backgroundColor: i === imgIdx ? '#111827' : 'rgba(0,0,0,0.2)',
                      }}
                    />
                  ))}
                </View>
              )}

              {/* Image counter */}
              {images.length > 1 && (
                <View
                  style={{ position: 'absolute', bottom: 12, right: 12 }}
                  className="bg-black/50 px-2 py-0.5 rounded-full"
                >
                  <Text className="text-white text-xs">{imgIdx + 1}/{images.length}</Text>
                </View>
              )}
            </>
          ) : (
            <View
              style={{ aspectRatio: 1, backgroundColor: '#F9FAFB' }}
              className="items-center justify-center"
            >
              <MaterialIcons name="shopping-bag" size={96} color="#E5E7EB" />
            </View>
          )}

          {/* Floating action buttons */}
          <View
            style={{ position: 'absolute', top: insets.top + 8, left: 0, right: 0 }}
            className="flex-row items-center justify-between px-4"
          >
            <TouchableOpacity
              onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')}
              className="w-9 h-9 rounded-full bg-white/90 items-center justify-center"
              style={{ elevation: 3, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4 }}
            >
              <MaterialIcons name="arrow-back" size={20} color="#111827" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShare}
              className="w-9 h-9 rounded-full bg-white/90 items-center justify-center"
              style={{ elevation: 3, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4 }}
            >
              <MaterialIcons name="share" size={18} color="#111827" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Thumbnail strip */}
        {images.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10, gap: 8 }}
            style={{ backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#F3F4F6' }}
          >
            {images.map((img, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  setImgIdx(i);
                  galleryRef.current?.scrollToIndex({ index: i, animated: true });
                }}
                style={{
                  borderWidth: 2,
                  borderColor: imgIdx === i ? '#111827' : '#E5E7EB',
                  borderRadius: 8,
                  overflow: 'hidden',
                }}
              >
                <Image source={{ uri: img.url }} style={{ width: 52, height: 52 }} contentFit="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ════════════════════════════════════════════════════════════════
            2. PRODUCT INFO
        ════════════════════════════════════════════════════════════════ */}
        <View className="px-4 pt-4 pb-3 gap-2">
          {/* Brand + Category breadcrumb */}
          <View className="flex-row items-center gap-1.5 flex-wrap">
            {product.brand && (
              <Text className="text-blue-500 text-xs font-semibold">{product.brand}</Text>
            )}
            {product.brand && product.category?.name && (
              <Text className="text-gray-300 text-xs">•</Text>
            )}
            {product.category?.name && (
              <TouchableOpacity onPress={() => product.category?.slug && router.push(`/categories`)}>
                <Text className="text-gray-400 text-xs">{product.category.name}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Product name */}
          <Text className="text-gray-900 font-bold text-xl leading-snug">{product.name}</Text>

          {/* SKU */}
          {product.sku && (
            <Text className="text-gray-400 text-[11px]">SKU: {product.sku}</Text>
          )}

          {/* Rating row */}
          {product.ratingCount > 0 && (
            <View className="flex-row items-center gap-2">
              <RatingStars rating={product.avgRating} size={15} />
              <Text className="text-gray-700 font-semibold text-sm">{product.avgRating?.toFixed(1)}</Text>
              <Text className="text-gray-400 text-sm">({product.ratingCount} reviews)</Text>
            </View>
          )}

          {/* Pricing */}
          <View className="flex-row items-end gap-3 mt-1">
            <Text className="text-3xl font-extrabold text-gray-900">{formatPrice(product.price)}</Text>
            {product.compareAtPrice > product.price && (
              <View className="gap-0.5 pb-0.5">
                <Text className="text-gray-400 line-through text-base">{formatPrice(product.compareAtPrice)}</Text>
              </View>
            )}
            {discountPct && (
              <View className="bg-red-500 px-2 py-0.5 rounded-full pb-0.5">
                <Text className="text-white text-xs font-bold">{discountPct}% OFF</Text>
              </View>
            )}
          </View>

          {/* Savings */}
          {savingsAmt > 0 && (
            <View className="flex-row items-center gap-1">
              <MaterialIcons name="savings" size={14} color="#16A34A" />
              <Text className="text-green-600 font-semibold text-sm">
                You save {formatPrice(savingsAmt)}
              </Text>
            </View>
          )}

          {/* Stock + Delivery */}
          <View className="flex-row flex-wrap gap-x-4 gap-y-1 mt-1">
            {isOutOfStock ? (
              <View className="flex-row items-center gap-1">
                <MaterialIcons name="cancel" size={14} color="#EF4444" />
                <Text className="text-red-500 text-sm font-semibold">Out of Stock</Text>
              </View>
            ) : isLowStock ? (
              <View className="flex-row items-center gap-1">
                <MaterialIcons name="warning-amber" size={14} color="#F59E0B" />
                <Text className="text-amber-600 text-sm font-semibold">
                  Only {product.stock} left!
                </Text>
              </View>
            ) : (
              <View className="flex-row items-center gap-1">
                <MaterialIcons name="check-circle" size={14} color="#16A34A" />
                <Text className="text-green-600 text-sm font-semibold">In Stock</Text>
              </View>
            )}
            {!isOutOfStock && (
              <View className="flex-row items-center gap-1">
                <MaterialIcons name="local-shipping" size={14} color="#6B7280" />
                <Text className="text-gray-500 text-xs">Delivery by {getEstimatedDelivery()}</Text>
              </View>
            )}
          </View>
        </View>

        <Divider />

        {/* ════════════════════════════════════════════════════════════════
            3. VARIANTS
        ════════════════════════════════════════════════════════════════ */}
        {product.variants?.length > 0 && (
          <>
            <View className="px-4 py-4 gap-4">
              {product.variants.map((v) => {
                const selected = selectedVariants[v.name];
                return (
                  <View key={v._id || v.name} className="gap-2">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-gray-900 font-semibold text-sm">{v.name}:</Text>
                      <Text className="text-gray-600 text-sm">{selected || 'Select one'}</Text>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 8 }}
                    >
                      {(v.options || []).map((opt) => {
                        const isSelected = selected === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            onPress={() =>
                              setSelectedVariants((prev) => ({ ...prev, [v.name]: opt }))
                            }
                            className={`px-4 py-2 rounded-xl border ${
                              isSelected ? 'bg-black border-black' : 'bg-white border-gray-200'
                            }`}
                          >
                            <Text
                              className={`text-sm font-medium ${
                                isSelected ? 'text-white' : 'text-gray-700'
                              }`}
                            >
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                );
              })}
            </View>
            <Divider />
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            4. HIGHLIGHTS
        ════════════════════════════════════════════════════════════════ */}
        {highlights.length > 0 && (
          <>
            <View className="px-4 py-4">
              <Text className="text-gray-900 font-bold text-sm mb-3">Highlights</Text>
              <View className="gap-2">
                {highlights.map((h, i) => (
                  <View key={i} className="flex-row gap-2.5">
                    <MaterialIcons
                      name="check-circle"
                      size={15}
                      color="#16A34A"
                      style={{ marginTop: 2 }}
                    />
                    <Text className="text-gray-700 text-sm flex-1 leading-5">{h}</Text>
                  </View>
                ))}
              </View>
            </View>
            <Divider />
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            5. SPECIFICATIONS
        ════════════════════════════════════════════════════════════════ */}
        {product.specifications?.length > 0 && (
          <>
            <View className="px-4 py-4">
              <Text className="text-gray-900 font-bold text-sm mb-3">Specifications</Text>
              <View
                style={{ borderWidth: 1, borderColor: '#F3F4F6', borderRadius: 12, overflow: 'hidden' }}
              >
                {product.specifications.map((spec, i) => (
                  <View
                    key={spec.key || i}
                    style={{ backgroundColor: i % 2 === 0 ? '#F9FAFB' : '#fff' }}
                    className="flex-row px-3 py-2.5"
                  >
                    <Text className="text-gray-500 text-sm" style={{ flex: 0.45 }}>
                      {spec.key}
                    </Text>
                    <Text className="text-gray-900 font-medium text-sm" style={{ flex: 0.55 }}>
                      {spec.value}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
            <Divider />
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            6. DESCRIPTION
        ════════════════════════════════════════════════════════════════ */}
        <View className="px-4 py-4">
          <Text className="text-gray-900 font-bold text-sm mb-3">Product Description</Text>
          <Text
            className="text-gray-600 text-sm leading-6"
            numberOfLines={descExpanded ? undefined : 5}
          >
            {product.description}
          </Text>
          {product.description?.length > 220 && (
            <TouchableOpacity
              onPress={() => setDescExpanded((v) => !v)}
              className="mt-2 flex-row items-center gap-0.5 self-start"
            >
              <Text className="text-black font-semibold text-sm">
                {descExpanded ? 'Show Less' : 'Read More'}
              </Text>
              <MaterialIcons
                name={descExpanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                size={18}
                color="#111827"
              />
            </TouchableOpacity>
          )}
        </View>

        <Divider />

        {/* ════════════════════════════════════════════════════════════════
            7. POLICY BADGES
        ════════════════════════════════════════════════════════════════ */}
        <View className="px-4 py-4">
          <Text className="text-gray-900 font-bold text-sm mb-3">Why Shop Here</Text>
          <View className="gap-2.5">
            {[
              { icon: 'replay', bg: '#F0FDF4', color: '#16A34A', title: '7-Day Easy Returns', sub: 'No questions asked returns & replacements' },
              { icon: 'local-shipping', bg: '#EFF6FF', color: '#2563EB', title: 'Fast Delivery', sub: `Estimated delivery by ${getEstimatedDelivery()}` },
              { icon: 'verified-user', bg: '#F5F3FF', color: '#7C3AED', title: 'Brand Warranty', sub: 'Covered under manufacturer warranty terms' },
              { icon: 'security', bg: '#FFF7ED', color: '#EA580C', title: '100% Secure Payment', sub: 'Your payment info is fully encrypted' },
            ].map((item) => (
              <View
                key={item.title}
                className="flex-row items-center gap-3 px-3 py-2.5 rounded-xl"
                style={{ backgroundColor: item.bg }}
              >
                <MaterialIcons name={item.icon} size={20} color={item.color} />
                <View className="flex-1">
                  <Text className="text-gray-900 font-semibold text-sm">{item.title}</Text>
                  <Text className="text-gray-500 text-xs mt-0.5">{item.sub}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <Divider />

        {/* ════════════════════════════════════════════════════════════════
            8. RATINGS & REVIEWS
        ════════════════════════════════════════════════════════════════ */}
        <View className="px-4 py-4">
          <Text className="text-gray-900 font-bold text-base mb-4">Ratings & Reviews</Text>

          {/* Summary widget */}
          {summary && (
            <View className="flex-row gap-5 mb-5 pb-4 border-b border-gray-100">
              <View className="items-center justify-center gap-1">
                <Text style={{ fontSize: 44, fontWeight: '900', color: '#111827', lineHeight: 52 }}>
                  {(summary.avgRating || 0).toFixed(1)}
                </Text>
                <RatingStars rating={summary.avgRating} size={14} />
                <Text className="text-gray-400 text-xs mt-0.5">{summary.total || 0} ratings</Text>
              </View>
              <View className="flex-1 gap-1.5 justify-center">
                {[5, 4, 3, 2, 1].map((star) => (
                  <RatingBar
                    key={star}
                    star={star}
                    count={summary.breakdown?.[star] || 0}
                    total={summary.total || 0}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Sort pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
            className="mb-4"
          >
            {[
              { key: 'most_recent',    label: 'Most Recent' },
              { key: 'highest_rating', label: 'Highest Rated' },
              { key: 'lowest_rating',  label: 'Lowest Rated' },
              { key: 'most_helpful',   label: 'Most Helpful' },
            ].map((s) => {
              const active = reviewSort === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => { setReviewSort(s.key); setReviewsVisible(REVIEW_PAGE_SIZE); }}
                  className={`px-3 py-1.5 rounded-full border ${active ? 'bg-black border-black' : 'bg-white border-gray-200'}`}
                >
                  <Text className={`text-xs font-medium ${active ? 'text-white' : 'text-gray-600'}`}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Write / edit review CTA */}
          <TouchableOpacity
            onPress={() => {
              if (!currentUser) {
                showToast('Please login to write a review', 'error');
                return;
              }
              setShowWriteReview(true);
            }}
            activeOpacity={0.85}
            className={`flex-row items-center justify-center gap-2 py-3 rounded-xl mb-4 border ${
              myReview ? 'border-gray-200 bg-white' : 'border-black bg-black'
            }`}
          >
            <MaterialIcons
              name={myReview ? 'edit' : 'rate-review'}
              size={18}
              color={myReview ? '#111827' : '#fff'}
            />
            <Text className={`font-semibold text-sm ${myReview ? 'text-gray-900' : 'text-white'}`}>
              {myReview ? 'Edit Your Review' : 'Write a Review'}
            </Text>
          </TouchableOpacity>

          {/* Review list */}
          {reviewsLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator size="small" color="#000" />
            </View>
          ) : allReviews.length === 0 ? (
            <View className="items-center py-10 gap-2">
              <MaterialIcons name="rate-review" size={52} color="#E5E7EB" />
              <Text className="text-gray-900 font-semibold text-base">No reviews yet</Text>
              <Text className="text-gray-400 text-sm text-center">
                Be the first to review this product after purchase
              </Text>
            </View>
          ) : (
            <View className="gap-4">
              {shownReviews.map((review) => (
                <ReviewCard
                  key={review.reviewId}
                  review={review}
                  isOwn={review.user?.userId === currentUser?.userId}
                  productId={product.productId}
                  onEdit={() => setShowWriteReview(true)}
                  onDeleteSuccess={() => {
                    qc.invalidateQueries({ queryKey: ['reviews', product.productId] });
                    qc.invalidateQueries({ queryKey: ['rating-summary', product.productId] });
                    qc.invalidateQueries({ queryKey: ['product', slug] });
                  }}
                />
              ))}

              {/* Load more */}
              {reviewsVisible < allReviews.length && (
                <TouchableOpacity
                  onPress={() => setReviewsVisible((v) => v + REVIEW_PAGE_SIZE)}
                  className="py-3 border border-gray-200 rounded-xl items-center mt-1"
                >
                  <Text className="text-gray-700 font-semibold text-sm">
                    Show more reviews ({allReviews.length - reviewsVisible} remaining)
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* ════════════════════════════════════════════════════════════════
            9. RELATED PRODUCTS
        ════════════════════════════════════════════════════════════════ */}
        {relatedProducts.length > 0 && (
          <>
            <Divider />
            <View style={{ paddingTop: 20, paddingBottom: 12 }}>
              {/* Section header */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 14 }}>
                <View>
                  <Text style={{ color: '#111827', fontSize: 16, fontWeight: '800', letterSpacing: -0.3 }}>You May Also Like</Text>
                  <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 2 }}>From the same category</Text>
                </View>
                <TouchableOpacity
                  onPress={() => router.push('/categories')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#F3F4F6', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 }}
                >
                  <Text style={{ color: '#374151', fontSize: 12, fontWeight: '600' }}>See all</Text>
                  <MaterialIcons name="chevron-right" size={15} color="#374151" />
                </TouchableOpacity>
              </View>

              {/* Carousel */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 4 }}
                decelerationRate="fast"
                snapToInterval={CARD_W + 12}
                snapToAlignment="start"
              >
                {relatedProducts.map((item) => (
                  <RelatedCard key={item.productId} item={item} />
                ))}
              </ScrollView>
            </View>
          </>
        )}

        {/* Similar products — show only if we have 5+ related items */}
        {relatedProducts.length >= 5 && (
          <>
            <Divider />
            <View style={{ paddingTop: 20, paddingBottom: 12 }}>
              <View style={{ paddingHorizontal: 16, marginBottom: 14 }}>
                <Text style={{ color: '#111827', fontSize: 16, fontWeight: '800', letterSpacing: -0.3 }}>Similar Products</Text>
                <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 2 }}>More options for you</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 4 }}
                decelerationRate="fast"
                snapToInterval={CARD_W + 12}
                snapToAlignment="start"
              >
                {[...relatedProducts].reverse().map((item) => (
                  <RelatedCard key={`sim-${item.productId}`} item={item} />
                ))}
              </ScrollView>
            </View>
          </>
        )}
      </ScrollView>

      {/* ════════════════════════════════════════════════════════════════
          STICKY BOTTOM BAR
      ════════════════════════════════════════════════════════════════ */}
      <View
        style={{ paddingBottom: insets.bottom + 8 }}
        className="absolute bottom-0 left-0 right-0 px-4 pt-3 bg-white border-t border-gray-100"
      >
        {/* Low stock warning — shown while a stepper is active */}
        {isLowStock && !isOutOfStock && activeAction !== null && (
          <Text style={{ color: '#D97706', fontSize: 11, fontWeight: '600', textAlign: 'center', marginBottom: 6 }}>
            Only {product.stock} left in stock
          </Text>
        )}

        <View style={{ flexDirection: 'row', gap: 12 }}>

          {/* ── LEFT: Add to Cart button  OR  Cart stepper ── */}
          <View style={{ flex: 1 }}>
            {activeAction === 'cart' ? (
              <Animated.View style={{ opacity: stepperOpacity, transform: [{ scale: stepperScale }] }}>
                {/* [×] | [−] | count | [+] | [🛒] */}
                <View style={{
                  height: 48, flexDirection: 'row', alignItems: 'center',
                  borderRadius: 12, borderWidth: 1.5, borderColor: '#111827',
                  overflow: 'hidden', backgroundColor: '#fff',
                }}>
                  <TouchableOpacity
                    onPress={deactivate}
                    style={{ width: 34, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="close" size={14} color="#9CA3AF" />
                  </TouchableOpacity>
                  <View style={{ width: 1, height: 22, backgroundColor: '#E5E7EB' }} />
                  <TouchableOpacity
                    onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="remove" size={16} color={quantity <= 1 ? '#D1D5DB' : '#374151'} />
                  </TouchableOpacity>
                  <Text style={{ width: 26, textAlign: 'center', fontSize: 15, fontWeight: '800', color: '#111827' }}>
                    {quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    disabled={quantity >= maxQty}
                    style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="add" size={16} color={quantity >= maxQty ? '#D1D5DB' : '#374151'} />
                  </TouchableOpacity>
                  <View style={{ width: 1, height: 22, backgroundColor: '#E5E7EB' }} />
                  {/* Cart icon confirm button */}
                  <TouchableOpacity
                    onPress={() => cartMutation.mutate()}
                    disabled={cartMutation.isPending}
                    style={{ width: 46, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111827' }}
                  >
                    {cartMutation.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <MaterialIcons name="shopping-cart" size={18} color="#fff" />
                    )}
                  </TouchableOpacity>
                </View>
              </Animated.View>
            ) : (
              <TouchableOpacity
                onPress={activateCart}
                disabled={isOutOfStock}
                style={{
                  height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                  borderWidth: 1.5,
                  borderColor: isOutOfStock ? '#E5E7EB' : '#111827',
                  backgroundColor: isOutOfStock ? '#F9FAFB' : '#fff',
                }}
                activeOpacity={0.8}
              >
                <Text style={{ fontWeight: '700', fontSize: 14, color: isOutOfStock ? '#9CA3AF' : '#111827' }}>
                  {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ── RIGHT: Buy Now button  OR  Buy Now stepper ── */}
          <View style={{ flex: 1 }}>
            {activeAction === 'buyNow' ? (
              <Animated.View style={{ opacity: stepperOpacity, transform: [{ scale: stepperScale }] }}>
                {/* [×] | [−] | count | [+] | [→] */}
                <View style={{
                  height: 48, flexDirection: 'row', alignItems: 'center',
                  borderRadius: 12, overflow: 'hidden', backgroundColor: '#111827',
                }}>
                  <TouchableOpacity
                    onPress={deactivate}
                    style={{ width: 34, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="close" size={14} color="rgba(255,255,255,0.45)" />
                  </TouchableOpacity>
                  <View style={{ width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.15)' }} />
                  <TouchableOpacity
                    onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="remove" size={16} color={quantity <= 1 ? 'rgba(255,255,255,0.25)' : '#fff'} />
                  </TouchableOpacity>
                  <Text style={{ width: 26, textAlign: 'center', fontSize: 15, fontWeight: '800', color: '#fff' }}>
                    {quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    disabled={quantity >= maxQty}
                    style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <MaterialIcons name="add" size={16} color={quantity >= maxQty ? 'rgba(255,255,255,0.25)' : '#fff'} />
                  </TouchableOpacity>
                  <View style={{ width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.15)' }} />
                  {/* Arrow forward confirm button */}
                  <TouchableOpacity
                    onPress={confirmBuyNow}
                    style={{ width: 46, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' }}
                  >
                    <MaterialIcons name="arrow-forward" size={18} color="#fff" />
                  </TouchableOpacity>
                </View>
              </Animated.View>
            ) : (
              <TouchableOpacity
                onPress={activateBuyNow}
                disabled={isOutOfStock}
                style={{
                  height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: isOutOfStock ? '#D1D5DB' : '#111827',
                }}
                activeOpacity={0.8}
              >
                <Text style={{ fontWeight: '700', fontSize: 14, color: isOutOfStock ? '#6B7280' : '#fff' }}>
                  Buy Now
                </Text>
              </TouchableOpacity>
            )}
          </View>

        </View>
      </View>

      {/* ── Write / Edit Review sheet ──────────────────────────────────── */}
      <WriteReviewSheet
        visible={showWriteReview}
        onClose={() => setShowWriteReview(false)}
        productId={product.productId}
        existingReview={myReview}
        onSuccess={() => {
          setShowWriteReview(false);
          qc.invalidateQueries({ queryKey: ['reviews', product.productId, reviewSort] });
          qc.invalidateQueries({ queryKey: ['rating-summary', product.productId] });
          qc.invalidateQueries({ queryKey: ['product', slug] });
        }}
      />
    </View>
  );
}
