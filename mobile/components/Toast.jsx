import { useEffect, useRef } from 'react';
import { View, Text } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSequence } from 'react-native-reanimated';
import { create } from 'zustand';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const useToastStore = create((set) => ({
  message: '', type: 'success', visible: false,
  show: (message, type = 'success') => set({ message, type, visible: true }),
  hide: () => set({ visible: false }),
}));

export function showToast(message, type = 'success') {
  useToastStore.getState().show(message, type);
}

export default function Toast() {
  const { message, type, visible, hide } = useToastStore();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(-100);
  const timer = useRef(null);
  useEffect(() => {
    if (visible) {
      translateY.value = withSequence(withTiming(0, { duration: 300 }), withTiming(0, { duration: 2400 }), withTiming(-100, { duration: 300 }));
      clearTimeout(timer.current);
      timer.current = setTimeout(hide, 3000);
    }
  }, [visible, message]);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  if (!message) return null;
  const bg = type === 'error' ? '#EF4444' : type === 'warning' ? '#F59E0B' : '#22C55E';
  return (
    <Animated.View style={[animStyle, { top: insets.top + 8, position: 'absolute', left: 16, right: 16, zIndex: 999 }]}>
      <View style={{ backgroundColor: bg }} className="px-5 py-3.5 rounded-2xl shadow-md">
        <Text className="text-white font-medium text-sm">{message}</Text>
      </View>
    </Animated.View>
  );
}
