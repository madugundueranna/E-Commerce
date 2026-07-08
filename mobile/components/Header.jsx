import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

export default function Header({ title, onBack, rightIcon, onRightPress, rightLabel }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 8 }} className="flex-row items-center px-4 pb-3 bg-white border-b border-gray-100">
      <TouchableOpacity onPress={onBack || (() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))} className="w-9 h-9 rounded-full bg-black items-center justify-center mr-3">
        <MaterialIcons name="arrow-back" size={20} color="#fff" />
      </TouchableOpacity>
      <Text className="flex-1 text-lg font-semibold text-gray-900">{title}</Text>
      {rightIcon && (
        <TouchableOpacity onPress={onRightPress} className="w-9 h-9 items-center justify-center">
          <MaterialIcons name={rightIcon} size={22} color="#111827" />
        </TouchableOpacity>
      )}
      {rightLabel && (
        <TouchableOpacity onPress={onRightPress}>
          <Text className="text-gray-500 text-sm">{rightLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
