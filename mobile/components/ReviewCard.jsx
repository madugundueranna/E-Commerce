import { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, Alert, TouchableWithoutFeedback, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import RatingStars from './RatingStars';
import { markReviewHelpful, deleteReview } from '../lib/api/productApi';
import { showToast } from './Toast';

const { width: SCREEN_W } = Dimensions.get('window');

export default function ReviewCard({ review, isOwn, productId, onEdit, onDeleteSuccess }) {
  const [fullscreenUri, setFullscreenUri] = useState(null);
  const [helpful, setHelpful] = useState(false);
  const [helpfulCount, setHelpfulCount] = useState(review.helpfulCount || 0);

  const helpfulMutation = useMutation({
    mutationFn: () => markReviewHelpful(productId, review.reviewId),
    onSuccess: (data) => {
      const nowHelpful = data?.helpful ?? !helpful;
      setHelpful(nowHelpful);
      setHelpfulCount((c) => nowHelpful ? c + 1 : Math.max(0, c - 1));
    },
    onError: (err) => showToast(err.message || 'Error', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteReview(productId, review.reviewId),
    onSuccess: () => {
      showToast('Review deleted');
      onDeleteSuccess?.();
    },
    onError: (err) => showToast(err.message || 'Could not delete', 'error'),
  });

  const handleDelete = () =>
    Alert.alert(
      'Delete Review',
      'Are you sure you want to delete your review? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
      ]
    );

  const initials = (review.user?.name || 'U')[0].toUpperCase();
  const formattedDate = new Date(review.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <View className="pb-4 border-b border-gray-100">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-row items-center gap-2.5 flex-1">
          <View className="w-9 h-9 rounded-full bg-gray-800 items-center justify-center overflow-hidden">
            {review.user?.avatar ? (
              <Image
                source={{ uri: review.user.avatar }}
                style={{ width: 36, height: 36 }}
                contentFit="cover"
              />
            ) : (
              <Text className="text-white font-semibold text-sm">{initials}</Text>
            )}
          </View>
          <View className="flex-1">
            <Text className="text-gray-900 font-semibold text-sm leading-tight">
              {review.user?.name || 'Anonymous'}
            </Text>
            <Text className="text-gray-400 text-xs mt-0.5">{formattedDate}</Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          {review.isVerifiedPurchase && (
            <View className="flex-row items-center gap-0.5 bg-green-50 px-2 py-0.5 rounded-full">
              <MaterialIcons name="verified" size={11} color="#16A34A" />
              <Text className="text-green-700 text-[10px] font-semibold">Verified</Text>
            </View>
          )}
          {isOwn && (
            <View className="flex-row gap-1">
              <TouchableOpacity
                onPress={onEdit}
                className="w-7 h-7 rounded-full bg-gray-100 items-center justify-center"
              >
                <MaterialIcons name="edit" size={13} color="#6B7280" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDelete}
                disabled={deleteMutation.isPending}
                className="w-7 h-7 rounded-full bg-red-50 items-center justify-center"
              >
                <MaterialIcons name="delete-outline" size={13} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* ── Rating + title ─────────────────────────────────────────────── */}
      <View className="flex-row items-center gap-2 mb-1.5">
        <RatingStars rating={review.rating} size={14} />
        {review.title ? (
          <Text className="text-gray-900 font-semibold text-sm flex-1" numberOfLines={1}>
            {review.title}
          </Text>
        ) : null}
      </View>

      {/* ── Comment ────────────────────────────────────────────────────── */}
      {review.comment ? (
        <Text className="text-gray-600 text-sm leading-[22px] mb-2">{review.comment}</Text>
      ) : null}

      {/* ── Review images ──────────────────────────────────────────────── */}
      {review.images?.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
          className="mb-3"
          nestedScrollEnabled
        >
          {review.images.map((img, i) => (
            <TouchableOpacity key={i} onPress={() => setFullscreenUri(img.url)} activeOpacity={0.85}>
              <Image
                source={{ uri: img.url }}
                style={{ width: 72, height: 72, borderRadius: 8, backgroundColor: '#F3F4F6' }}
                contentFit="cover"
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* ── Helpful button ─────────────────────────────────────────────── */}
      <TouchableOpacity
        onPress={() => helpfulMutation.mutate()}
        disabled={helpfulMutation.isPending || isOwn}
        className="flex-row items-center gap-1.5 self-start"
        activeOpacity={0.7}
      >
        <MaterialIcons
          name={helpful ? 'thumb-up' : 'thumb-up-off-alt'}
          size={15}
          color={helpful ? '#111827' : '#9CA3AF'}
        />
        <Text className={`text-xs ${helpful ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
          {helpfulCount > 0
            ? `${helpfulCount} ${helpfulCount === 1 ? 'person' : 'people'} found this helpful`
            : 'Helpful?'}
        </Text>
      </TouchableOpacity>

      {/* ── Full-screen image viewer ────────────────────────────────────── */}
      {fullscreenUri && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setFullscreenUri(null)}>
          <TouchableWithoutFeedback onPress={() => setFullscreenUri(null)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' }}>
              <Image
                source={{ uri: fullscreenUri }}
                style={{ width: SCREEN_W, height: SCREEN_W * 1.1 }}
                contentFit="contain"
              />
              <TouchableOpacity
                onPress={() => setFullscreenUri(null)}
                style={{ position: 'absolute', top: 48, right: 16 }}
                className="w-9 h-9 bg-white/20 rounded-full items-center justify-center"
              >
                <MaterialIcons name="close" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}
    </View>
  );
}
