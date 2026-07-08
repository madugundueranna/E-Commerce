import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  ActivityIndicator, Keyboard,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { searchAutocomplete } from '../lib/api/productApi';

// Icon per suggestion type
const TYPE_ICON = {
  product: 'shopping-bag',
  category: 'category',
  brand: 'store',
  tag: 'label',
};

const TYPE_COLOR = {
  product: '#6366F1',
  category: '#059669',
  brand: '#D97706',
  tag: '#0891B2',
};

function Highlighted({ text, query }) {
  if (!query) return <Text className="text-gray-900 text-sm font-medium flex-1" numberOfLines={1}>{text}</Text>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <Text className="text-gray-900 text-sm font-medium flex-1" numberOfLines={1}>{text}</Text>;
  return (
    <Text className="text-gray-900 text-sm font-medium flex-1" numberOfLines={1}>
      {text.slice(0, idx)}
      <Text className="text-indigo-600 font-bold">{text.slice(idx, idx + query.length)}</Text>
      {text.slice(idx + query.length)}
    </Text>
  );
}

function SuggestionRow({ item, query, onSelect }) {
  const icon = TYPE_ICON[item.type] || 'search';
  const color = TYPE_COLOR[item.type] || '#6B7280';

  return (
    <TouchableOpacity
      onPress={() => onSelect(item)}
      className="flex-row items-center px-4 py-3 border-b border-gray-50 active:bg-gray-50"
      activeOpacity={0.7}
    >
      {/* Left: image (product/category) or colored icon */}
      {item.image ? (
        <Image
          source={{ uri: item.image }}
          style={{ width: 36, height: 36, borderRadius: 8 }}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
      ) : (
        <View style={{ backgroundColor: color + '18', width: 36, height: 36, borderRadius: 8 }}
          className="items-center justify-center">
          <MaterialIcons name={icon} size={18} color={color} />
        </View>
      )}

      {/* Text */}
      <View className="flex-1 ml-3">
        <Highlighted text={item.name} query={query} />
        {item.subtitle ? (
          <Text className="text-gray-400 text-xs mt-0.5" numberOfLines={1}>{item.subtitle}</Text>
        ) : null}
      </View>

      {/* Type badge */}
      <View style={{ backgroundColor: color + '18' }} className="px-2 py-0.5 rounded-full ml-2">
        <Text style={{ color, fontSize: 10 }} className="font-semibold capitalize">{item.type}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function SearchAutocomplete({
  value,
  onChangeText,
  onSubmit,
  placeholder = 'Search products, brands...',
  autoFocus = false,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);

  const fetchSuggestions = useCallback(async (q) => {
    if (!q || q.trim().length < 1) {
      setSuggestions([]);
      setShowDropdown(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await searchAutocomplete(q.trim(), 10);
      setSuggestions(data?.suggestions || []);
      setShowDropdown(true);
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!value || value.trim().length < 1) {
      setSuggestions([]);
      setShowDropdown(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 350);
    return () => clearTimeout(debounceRef.current);
  }, [value, fetchSuggestions]);

  const handleSelect = (item) => {
    setShowDropdown(false);
    setSuggestions([]);
    Keyboard.dismiss();
    if (item.type === 'product') {
      router.push(`/product/${item.slug}`);
    } else if (item.type === 'category') {
      router.push({
        pathname: '/category/[categoryId]',
        params: { categoryId: item.categoryId, name: item.name, image: item.image || '' },
      });
    } else if (item.type === 'brand') {
      onChangeText?.(item.name);
      onSubmit?.(item.name);
    } else if (item.type === 'tag') {
      onChangeText?.(item.name);
      onSubmit?.(item.name);
    }
  };

  const handleSubmit = () => {
    setShowDropdown(false);
    setSuggestions([]);
    onSubmit?.();
  };

  return (
    <View className="relative">
      {/* Input row */}
      <View className="flex-row items-center bg-gray-100 rounded-2xl px-4 py-3 gap-3">
        <MaterialIcons name="search" size={18} color={loading ? '#6366F1' : '#9CA3AF'} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={handleSubmit}
          onFocus={() => value?.trim().length > 0 && setShowDropdown(true)}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          returnKeyType="search"
          autoFocus={autoFocus}
          className="flex-1 text-gray-900 text-sm"
        />
        {loading && <ActivityIndicator size="small" color="#6366F1" />}
        {value?.length > 0 && !loading && (
          <TouchableOpacity onPress={() => { onChangeText?.(''); setSuggestions([]); setShowDropdown(false); }}>
            <MaterialIcons name="close" size={16} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Dropdown */}
      {showDropdown && suggestions.length > 0 && (
        <View className="absolute left-0 right-0 bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
          style={{ top: 52, zIndex: 999, elevation: 8 }}>
          <FlatList
            data={suggestions}
            keyExtractor={(item, i) => `${item.type}-${item.id || item.name}-${i}`}
            renderItem={({ item }) => (
              <SuggestionRow item={item} query={value} onSelect={handleSelect} />
            )}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={false}
          />
          {/* Full search footer */}
          <TouchableOpacity
            onPress={handleSubmit}
            className="flex-row items-center px-4 py-3 bg-gray-50 gap-3"
            activeOpacity={0.7}
          >
            <MaterialIcons name="search" size={18} color="#6366F1" />
            <Text className="text-indigo-600 text-sm font-semibold flex-1">
              Search all results for "{value}"
            </Text>
            <MaterialIcons name="arrow-forward" size={16} color="#6366F1" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
