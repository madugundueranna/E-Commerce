import { View, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function RatingStars({ rating = 0, size = 16, interactive = false, onRate }) {
  return (
    <View className="flex-row gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <TouchableOpacity key={i} onPress={() => interactive && onRate?.(i)} disabled={!interactive} activeOpacity={interactive ? 0.7 : 1}>
          <MaterialIcons name={i <= Math.round(rating) ? 'star' : 'star-border'} size={size} color={i <= Math.round(rating) ? '#FBBF24' : '#D1D5DB'} />
        </TouchableOpacity>
      ))}
    </View>
  );
}
