import { View, TextInput, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function SearchBar({ value, onChangeText, onPress, onSubmit, placeholder = 'Search products...' }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={onPress ? 0.7 : 1} className="flex-row items-center bg-gray-100 rounded-full px-4 py-3 gap-3">
      <MaterialIcons name="search" size={18} color="#9CA3AF" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        editable={!onPress}
        returnKeyType="search"
        className="flex-1 text-gray-900 text-sm"
        pointerEvents={onPress ? 'none' : 'auto'}
      />
    </TouchableOpacity>
  );
}
