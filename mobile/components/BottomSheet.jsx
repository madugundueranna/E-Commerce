import { useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, TouchableWithoutFeedback, ScrollView, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

const { height: SCREEN_H } = Dimensions.get('window');

export default function BottomSheet({ visible, onClose, title, children, snapHeight = 0.6 }) {
  const translateY = useSharedValue(SCREEN_H);
  useEffect(() => { translateY.value = withTiming(visible ? 0 : SCREEN_H, { duration: 300 }); }, [visible]);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/40" />
      </TouchableWithoutFeedback>
      <Animated.View style={[animStyle, { height: SCREEN_H * snapHeight, position: 'absolute', bottom: 0, left: 0, right: 0 }]} className="bg-white rounded-t-3xl overflow-hidden">
        <View className="items-center pt-3 pb-2">
          <View className="w-10 h-1 rounded-full bg-gray-300" />
        </View>
        {title && (
          <View className="flex-row items-center justify-between px-4 pb-3 border-b border-gray-100">
            <Text className="text-gray-900 font-bold text-base">{title}</Text>
            <TouchableOpacity onPress={onClose}><Text className="text-gray-400 text-sm">Close</Text></TouchableOpacity>
          </View>
        )}
        <ScrollView contentContainerStyle={{ padding: 16 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </Animated.View>
    </Modal>
  );
}
