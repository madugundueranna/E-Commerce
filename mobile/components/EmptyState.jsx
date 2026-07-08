import { View, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { PrimaryButton } from './Button';

export default function EmptyState({ icon = 'category', title, message, cta, onCta }) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16 gap-4">
      <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center">
        <MaterialIcons name={icon} size={36} color="#9CA3AF" />
      </View>
      {title && <Text className="text-gray-900 font-semibold text-lg text-center">{title}</Text>}
      {message && <Text className="text-gray-500 text-base text-center">{message}</Text>}
      {cta && <PrimaryButton title={cta} onPress={onCta} className="mt-2 px-8" />}
    </View>
  );
}
