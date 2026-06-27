import { TouchableOpacity, Text } from 'react-native';

export default function CategoryChip({ label, active, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`px-4 py-2 rounded-full mr-2 ${active ? 'bg-black' : 'bg-gray-100'}`}
      activeOpacity={0.8}
    >
      <Text className={`font-medium text-sm ${active ? 'text-white' : 'text-gray-600'}`}>{label}</Text>
    </TouchableOpacity>
  );
}
