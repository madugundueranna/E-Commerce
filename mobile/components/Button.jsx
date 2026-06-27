import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';

export function PrimaryButton({ title, onPress, loading, disabled, className = '' }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading || disabled}
      className={`bg-black rounded-xl py-4 items-center justify-center ${loading || disabled ? 'opacity-50' : ''} ${className}`}
      activeOpacity={0.85}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-semibold text-base">{title}</Text>}
    </TouchableOpacity>
  );
}

export function OutlineButton({ title, onPress, loading, disabled, className = '' }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading || disabled}
      className={`border border-gray-200 bg-white rounded-xl py-4 items-center justify-center ${loading || disabled ? 'opacity-50' : ''} ${className}`}
      activeOpacity={0.85}
    >
      {loading ? <ActivityIndicator color="#000" /> : <Text className="text-gray-900 font-semibold text-base">{title}</Text>}
    </TouchableOpacity>
  );
}
