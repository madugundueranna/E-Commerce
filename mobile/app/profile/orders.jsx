import { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { Image } from 'expo-image';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import Header from '../../components/Header';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import { formatPrice } from '../../components/PriceText';
import { getOrders } from '../../lib/api/orderApi';

const TABS = ['All', 'Active', 'Delivered', 'Cancelled'];
const TAB_STATUS = { Active: ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery'], Delivered: ['delivered'], Cancelled: ['canceled', 'returned'] };

export default function OrdersScreen() {
  const [activeTab, setActiveTab] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const { data, isLoading, refetch } = useQuery({ queryKey: ['orders'], queryFn: () => getOrders({ limit: 20 }) });
  const allOrders = data?.orders || [];
  const filtered = activeTab === 'All' ? allOrders : allOrders.filter((o) => TAB_STATUS[activeTab]?.includes(o.status));

  const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };

  const renderItem = ({ item: order }) => (
    <TouchableOpacity onPress={() => router.push({ pathname: '/order-detail', params: { orderId: order.orderId } })} className="bg-white rounded-2xl p-4 mb-3 gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-gray-400 text-xs">{order.orderId || order._id?.slice(-8).toUpperCase()}</Text>
        <Badge status={order.status} />
      </View>
      {order.items?.slice(0, 2).map((item, i) => (
        <View key={i} className="flex-row gap-3 items-center">
          <Image source={{ uri: item.image || item.product?.images?.[0]?.url }} style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: '#F3F4F6' }} contentFit="cover" />
          <View className="flex-1"><Text className="font-medium text-gray-900 text-sm" numberOfLines={1}>{item.name}</Text><Text className="text-gray-400 text-xs">Qty: {item.quantity}</Text></View>
          <Text className="font-semibold text-gray-900">{formatPrice(item.price * item.quantity)}</Text>
        </View>
      ))}
      {order.items?.length > 2 && <Text className="text-gray-400 text-xs">+{order.items.length - 2} more items</Text>}
      <View className="flex-row items-center justify-between border-t border-gray-100 pt-3">
        <Text className="text-gray-500 text-sm">Total: <Text className="font-bold text-gray-900">{formatPrice(order.total)}</Text></Text>
        <Text className="text-gray-400 text-xs">{new Date(order.createdAt).toLocaleDateString('en-IN')}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-gray-50">
      <Header title="My Orders" />
      <View className="flex-row px-4 py-3 gap-2 bg-white border-b border-gray-100">
        {TABS.map((t) => (
          <TouchableOpacity key={t} onPress={() => setActiveTab(t)} className={`px-4 py-1.5 rounded-full ${activeTab === t ? 'bg-black' : 'bg-gray-100'}`}>
            <Text className={`text-sm font-medium ${activeTab === t ? 'text-white' : 'text-gray-600'}`}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {isLoading ? (
        <View className="flex-1 items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(o) => o._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={<EmptyState icon="bag-outline" title="No orders yet" message="When you place an order, it'll appear here" />}
        />
      )}
    </View>
  );
}
