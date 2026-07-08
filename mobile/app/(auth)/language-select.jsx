import { View, Text, TouchableOpacity, FlatList } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
];

export default function LanguageSelectScreen() {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState('en');
  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }}>
      <View className="px-4 mb-6">
        <TouchableOpacity onPress={() => router.canGoBack() ? router.back() : router.replace('/(auth)/welcome')} className="w-9 h-9 rounded-full bg-black items-center justify-center mb-4">
          <MaterialIcons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-gray-900">Select Language</Text>
        <Text className="text-gray-500 mt-1">Choose your preferred language</Text>
      </View>
      <FlatList
        data={LANGUAGES}
        keyExtractor={(item) => item.code}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        ItemSeparatorComponent={() => <View className="h-2" />}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => setSelected(item.code)}
            className={`flex-row items-center justify-between p-4 rounded-2xl border ${selected === item.code ? 'border-black bg-gray-50' : 'border-gray-200 bg-white'}`}
          >
            <View>
              <Text className="font-semibold text-gray-900 text-base">{item.native}</Text>
              <Text className="text-gray-400 text-sm">{item.label}</Text>
            </View>
            {selected === item.code && <MaterialIcons name="check-circle" size={22} color="#000" />}
          </TouchableOpacity>
        )}
      />
      <View className="px-4 mt-4">
        <TouchableOpacity
          onPress={() => router.push('/(auth)/register')}
          className="bg-black rounded-xl py-4 items-center"
        >
          <Text className="text-white font-semibold text-base">Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
