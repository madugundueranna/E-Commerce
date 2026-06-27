import { View, Text, TouchableOpacity } from 'react-native';

export default function QuantityStepper({ value, onDecrement, onIncrement, min = 1, max = 99 }) {
  return (
    <View className="flex-row items-center border border-gray-200 rounded-xl overflow-hidden">
      <TouchableOpacity onPress={onDecrement} disabled={value <= min} className="w-9 h-9 items-center justify-center bg-gray-50">
        <Text className="text-gray-900 text-lg font-medium">−</Text>
      </TouchableOpacity>
      <Text className="w-9 text-center text-gray-900 font-semibold">{value}</Text>
      <TouchableOpacity onPress={onIncrement} disabled={value >= max} className="w-9 h-9 items-center justify-center bg-gray-50">
        <Text className="text-gray-900 text-lg font-medium">+</Text>
      </TouchableOpacity>
    </View>
  );
}
