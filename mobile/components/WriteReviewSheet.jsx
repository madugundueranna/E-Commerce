import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useMutation } from '@tanstack/react-query';
import BottomSheet from './BottomSheet';
import { showToast } from './Toast';
import { submitReview, updateReview } from '../lib/api/productApi';

const RATING_LABELS = ['', 'Terrible', 'Poor', 'Average', 'Good', 'Excellent'];

export default function WriteReviewSheet({ visible, onClose, productId, existingReview, onSuccess }) {
  const isEdit = !!existingReview;

  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [images, setImages] = useState([]);

  // Sync state when existingReview changes (edit mode)
  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating || 0);
      setTitle(existingReview.title || '');
      setComment(existingReview.comment || '');
      setImages([]);
    }
  }, [existingReview?.reviewId]);

  // Reset when closing
  useEffect(() => {
    if (!visible && !isEdit) {
      setRating(0);
      setTitle('');
      setComment('');
      setImages([]);
    }
  }, [visible]);

  const mutation = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append('rating', String(rating));
      if (title.trim()) formData.append('title', title.trim());
      if (comment.trim()) formData.append('comment', comment.trim());
      images.forEach((img, i) => {
        formData.append('images', {
          uri: img.uri,
          type: img.mimeType || 'image/jpeg',
          name: `review_img_${i}.jpg`,
        });
      });
      return isEdit
        ? updateReview(productId, existingReview.reviewId, formData)
        : submitReview(productId, formData);
    },
    onSuccess: () => {
      showToast(isEdit ? 'Review updated!' : 'Review submitted! Thank you.');
      onSuccess?.();
    },
    onError: (err) => showToast(err.message || 'Failed to submit review', 'error'),
  });

  const pickImages = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showToast('Photo library access is required to add images', 'error');
        return;
      }
      const remaining = 5 - images.length;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.72,
        exif: false,
      });
      if (!result.canceled) {
        setImages((prev) => [...prev, ...result.assets].slice(0, 5));
      }
    } catch {
      showToast('Could not open photo library', 'error');
    }
  };

  const removeImage = (idx) => setImages((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = () => {
    if (rating === 0) {
      showToast('Please select a star rating', 'error');
      return;
    }
    mutation.mutate();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isEdit ? 'Edit Your Review' : 'Write a Review'}
      snapHeight={0.88}
    >
      {/* ── Star rating picker ──────────────────────────────────────── */}
      <View className="items-center gap-1.5 mb-5">
        <Text className="text-gray-500 text-sm">Tap to rate *</Text>
        <View className="flex-row gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <TouchableOpacity key={i} onPress={() => setRating(i)} activeOpacity={0.7} className="p-1">
              <MaterialIcons
                name={i <= rating ? 'star' : 'star-border'}
                size={38}
                color={i <= rating ? '#FBBF24' : '#D1D5DB'}
              />
            </TouchableOpacity>
          ))}
        </View>
        {rating > 0 && (
          <Text className="text-gray-700 font-semibold text-sm">{RATING_LABELS[rating]}</Text>
        )}
      </View>

      {/* ── Review title ────────────────────────────────────────────── */}
      <View className="mb-3">
        <Text className="text-gray-700 font-semibold text-sm mb-1.5">Review Title</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Sum up your experience in one line"
          maxLength={100}
          placeholderTextColor="#9CA3AF"
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm"
        />
        <Text className="text-gray-400 text-xs text-right mt-1">{title.length}/100</Text>
      </View>

      {/* ── Comment ────────────────────────────────────────────────── */}
      <View className="mb-4">
        <Text className="text-gray-700 font-semibold text-sm mb-1.5">Your Review</Text>
        <TextInput
          value={comment}
          onChangeText={setComment}
          placeholder="What did you like or dislike? How was the quality, fit, and delivery?"
          maxLength={1000}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          placeholderTextColor="#9CA3AF"
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm"
          style={{ minHeight: 96 }}
        />
        <Text className="text-gray-400 text-xs text-right mt-1">{comment.length}/1000</Text>
      </View>

      {/* ── Photo picker ────────────────────────────────────────────── */}
      <View className="mb-5">
        <View className="flex-row items-center justify-between mb-1.5">
          <Text className="text-gray-700 font-semibold text-sm">Add Photos</Text>
          <Text className="text-gray-400 text-xs">{images.length}/5</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          nestedScrollEnabled
        >
          {images.map((img, i) => (
            <View key={img.uri || String(i)} className="relative">
              <Image
                source={{ uri: img.uri }}
                style={{ width: 72, height: 72, borderRadius: 10 }}
                contentFit="cover"
              />
              <TouchableOpacity
                onPress={() => removeImage(i)}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full items-center justify-center"
              >
                <MaterialIcons name="close" size={11} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
          {images.length < 5 && (
            <TouchableOpacity
              onPress={pickImages}
              style={{ width: 72, height: 72, borderRadius: 10, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D1D5DB' }}
              className="items-center justify-center gap-1"
              activeOpacity={0.7}
            >
              <MaterialIcons name="add-a-photo" size={22} color="#9CA3AF" />
              <Text className="text-gray-400 text-[10px]">Add</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>

      {/* ── Submit button ───────────────────────────────────────────── */}
      <TouchableOpacity
        onPress={handleSubmit}
        disabled={mutation.isPending}
        activeOpacity={0.85}
        className={`py-4 rounded-xl items-center justify-center flex-row gap-2 ${
          mutation.isPending ? 'bg-gray-300' : 'bg-black'
        }`}
      >
        {mutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <MaterialIcons name={isEdit ? 'save' : 'rate-review'} size={18} color="#fff" />
            <Text className="text-white font-bold text-base">
              {isEdit ? 'Update Review' : 'Submit Review'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </BottomSheet>
  );
}
