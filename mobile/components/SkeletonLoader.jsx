import { View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';

function Shimmer({ className = '' }) {
  const opacity = useSharedValue(0.4);
  useEffect(() => { opacity.value = withRepeat(withTiming(1, { duration: 800 }), -1, true); }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={style} className={`bg-gray-200 rounded-xl ${className}`} />;
}

export function SkeletonCard() {
  return (
    <View className="bg-white rounded-2xl overflow-hidden border border-gray-100 flex-1">
      <Shimmer className="w-full aspect-square rounded-none" />
      <View className="p-3 gap-2">
        <Shimmer className="h-3 w-1/2" />
        <Shimmer className="h-4 w-full" />
        <Shimmer className="h-4 w-3/4" />
      </View>
    </View>
  );
}

export function SkeletonRow() {
  return (
    <View className="flex-row gap-3 items-center py-3 border-b border-gray-100">
      <Shimmer className="w-16 h-16 rounded-2xl" />
      <View className="flex-1 gap-2">
        <Shimmer className="h-4 w-3/4" />
        <Shimmer className="h-3 w-1/2" />
      </View>
    </View>
  );
}
