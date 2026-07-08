import { View, Text, TouchableOpacity } from 'react-native';

export default function SectionHeader({ title, onSeeAll }) {
  return (
    <View className="flex-row items-center justify-between mb-3">
      <Text className="text-gray-900 font-semibold text-base">{title}</Text>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll} activeOpacity={0.6} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} className="py-1 px-2">
          <Text className="text-gray-500 text-sm font-medium">See All</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
