import { TouchableOpacity, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const ICON_MAP = {
  all: 'apps',
  electronics: 'devices',
  mobile: 'smartphone',
  phone: 'smartphone',
  laptop: 'laptop',
  tablet: 'tablet',
  computer: 'computer',
  fashion: 'checkroom',
  clothing: 'checkroom',
  shirt: 'checkroom',
  footwear: 'hiking',
  shoe: 'hiking',
  home: 'home',
  kitchen: 'kitchen',
  furniture: 'weekend',
  sports: 'sports-soccer',
  fitness: 'fitness-center',
  outdoor: 'park',
  toy: 'toys',
  kids: 'child-care',
  baby: 'child-friendly',
  book: 'menu-book',
  beauty: 'face',
  skincare: 'spa',
  health: 'local-pharmacy',
  grocery: 'local-grocery-store',
  food: 'restaurant',
  jewel: 'diamond',
  watch: 'watch',
  bag: 'shopping-bag',
  auto: 'directions-car',
  tool: 'build',
  camera: 'photo-camera',
  gaming: 'sports-esports',
  music: 'music-note',
  travel: 'flight',
  pet: 'pets',
};

function getIcon(label) {
  const lower = label.toLowerCase();
  for (const [key, icon] of Object.entries(ICON_MAP)) {
    if (lower.includes(key)) return icon;
  }
  return 'label';
}

export default function CategoryChip({ label, active, onPress }) {
  const icon = getIcon(label);
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`flex-row items-center gap-1.5 px-4 py-2 rounded-full mr-2 ${active ? 'bg-black' : 'bg-gray-100'}`}
      activeOpacity={0.8}
    >
      <MaterialIcons name={icon} size={14} color={active ? '#fff' : '#4B5563'} />
      <Text className={`font-medium text-sm ${active ? 'text-white' : 'text-gray-600'}`}>{label}</Text>
    </TouchableOpacity>
  );
}
