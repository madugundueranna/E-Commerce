import { View, Text, TextInput } from 'react-native';

export default function Input({ label, error, className = '', inputClassName = '', ...props }) {
  return (
    <View className={`gap-1 ${className}`}>
      {label && <Text className="text-gray-700 font-medium text-sm">{label}</Text>}
      <TextInput
        className={`bg-gray-100 rounded-xl px-4 py-3.5 text-gray-900 text-base border ${error ? 'border-red-400' : 'border-transparent'} ${inputClassName}`}
        placeholderTextColor="#9CA3AF"
        {...props}
      />
      {error && <Text className="text-red-500 text-xs">{error}</Text>}
    </View>
  );
}
