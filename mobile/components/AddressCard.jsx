import { View, Text, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function AddressCard({ address, selected, onSelect, onEdit }) {
  return (
    <TouchableOpacity onPress={onSelect} className={`border rounded-2xl p-4 mb-3 ${selected ? 'border-black bg-gray-50' : 'border-gray-200 bg-white'}`} activeOpacity={0.8}>
      <View className="flex-row items-start justify-between">
        <View className="flex-1">
          <View className="flex-row items-center gap-2 mb-1">
            <Text className="font-semibold text-gray-900">{address.fullName}</Text>
            {address.isDefault && <View className="bg-black px-2 py-0.5 rounded-full"><Text className="text-white text-xs">Default</Text></View>}
            <View className="bg-gray-100 px-2 py-0.5 rounded-full"><Text className="text-gray-500 text-xs capitalize">{address.type}</Text></View>
          </View>
          <Text className="text-gray-500 text-sm">{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ''}</Text>
          <Text className="text-gray-500 text-sm">{address.city}, {address.state} — {address.pincode}</Text>
          <Text className="text-gray-500 text-sm">{address.phone}</Text>
        </View>
        {onEdit && (
          <TouchableOpacity onPress={onEdit} className="w-8 h-8 items-center justify-center">
            <MaterialIcons name="edit" size={18} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}
