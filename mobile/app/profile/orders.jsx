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
const TAB_STATUS = {
  Active: ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery'],
  Delivered: ['delivered'],
  Cancelled: ['canceled', 'returned'],
};

export default function OrdersScreen() {
  const [activeTab, setActiveTab] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch, isError } = useQuery({
    queryKey: ['orders'],
    queryFn: () => getOrders({ limit: 50 }),
  });

  const allOrders = data?.orders || [];
  const filtered =
    activeTab === 'All' ? allOrders : allOrders.filter((o) => TAB_STATUS[activeTab]?.includes(o.status));

  const tabCount = (tab) => {
    if (tab === 'All') return allOrders.length;
    return allOrders.filter((o) => TAB_STATUS[tab]?.includes(o.status)).length;
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const renderItem = ({ item: order }) => (
    <TouchableOpacity
      onPress={() => router.push({ pathname: '/order-detail', params: { orderId: order.orderId } })}
      activeOpacity={0.7}
      className="bg-white rounded-2xl mb-3 overflow-hidden"
      style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 }}
    >
      {/* Header row */}
      <View className="flex-row items-center justify-between px-4 pt-4 pb-3 border-b border-gray-100">
        <View>
          <Text className="text-[10px] text-gray-400 mb-0.5 uppercase tracking-wider">Order ID</Text>
          <Text className="font-semibold text-gray-900 text-sm">{order.orderId}</Text>
        </View>
        <Badge status={order.status} />
      </View>

      {/* Items preview */}
      <View className="px-4 py-3 gap-3">
        {order.items?.slice(0, 2).map((item, i) => (
          <View key={item.productId || item._id || String(i)} className="flex-row items-center gap-3">
            <View
              style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: '#F3F4F6', overflow: 'hidden' }}
            >
              <Image
                source={{ uri: item.image || item.product?.images?.[0]?.url }}
                style={{ width: 56, height: 56 }}
                contentFit="cover"
              />
            </View>
            <View className="flex-1">
              <Text className="font-medium text-gray-900 text-sm" numberOfLines={1}>
                {item.name}
              </Text>
              {item.variant && (
                <Text className="text-gray-400 text-xs mt-0.5">{Object.values(item.variant).join(' · ')}</Text>
              )}
              <Text className="text-gray-400 text-xs mt-0.5">Qty: {item.quantity}</Text>
            </View>
            <Text className="font-semibold text-gray-900 text-sm">{formatPrice(item.price * item.quantity)}</Text>
          </View>
        ))}
        {order.items?.length > 2 && (
          <Text className="text-gray-400 text-xs">
            +{order.items.length - 2} more item{order.items.length - 2 > 1 ? 's' : ''}
          </Text>
        )}
      </View>

      {/* Footer */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-100">
        <View className="flex-row items-center gap-1.5">
          <Text className="text-gray-500 text-sm">Total</Text>
          <Text className="font-bold text-gray-900">{formatPrice(order.total)}</Text>
        </View>
        <Text className="text-gray-400 text-xs">
          {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View className="flex-1 bg-gray-50">
      <Header title="My Orders" />

      {/* Tab bar */}
      <View className="bg-white border-b border-gray-100 px-4 py-2 flex-row gap-2">
        {TABS.map((t) => {
          const count = tabCount(t);
          const active = activeTab === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setActiveTab(t)}
              className={`flex-row items-center gap-1 px-3 py-1.5 rounded-full ${active ? 'bg-black' : 'bg-gray-100'}`}
            >
              <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-gray-600'}`}>{t}</Text>
              {count > 0 && (
                <View
                  className={`w-4 h-4 rounded-full items-center justify-center ${active ? 'bg-white/20' : 'bg-gray-300'}`}
                >
                  <Text className={`text-[9px] font-bold leading-none ${active ? 'text-white' : 'text-gray-600'}`}>
                    {count > 9 ? '9+' : count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#000" />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-gray-500 text-center">Couldn't load orders. Pull down to try again.</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(o) => o.orderId}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000" />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon="shopping-bag"
              title={activeTab === 'All' ? 'No orders yet' : `No ${activeTab.toLowerCase()} orders`}
              message={
                activeTab === 'All'
                  ? 'When you place an order, it will appear here'
                  : `You have no ${activeTab.toLowerCase()} orders`
              }
            />
          }
        />
      )}
    </View>
  );
}
