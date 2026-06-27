import { View, Text, TouchableOpacity } from 'react-native';

export default function SectionHeader({ title, onSeeAll }) {
  return (
    <View className="flex-row items-center justify-between mb-3">
      <Text className="text-gray-900 font-semibold text-base">{title}</Text>
      {onSeeAll && <TouchableOpacity onPress={onSeeAll}><Text className="text-gray-500 text-sm">See All</Text></TouchableOpacity>}
    </View>
  );
}
