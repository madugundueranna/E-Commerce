import { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { getNotifications, markAllRead, markRead, deleteNotification } from '../../../lib/api/notificationApi';
import EmptyState from '../../../components/EmptyState';

const TYPE_ICON = { order: 'bag-outline', promo: 'pricetag-outline', delivery: 'bicycle-outline', payment: 'card-outline', info: 'information-circle-outline' };

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, refetch } = useInfiniteQuery({
    queryKey: ['notifications'],
    queryFn: ({ pageParam }) => getNotifications({ cursor: pageParam, limit: 20 }),
    getNextPageParam: (last) => last?.nextCursor || undefined,
    initialPageParam: undefined,
  });

  const markAllMutation = useMutation({ mutationFn: markAllRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const markMutation = useMutation({ mutationFn: markRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const deleteMutation = useMutation({ mutationFn: deleteNotification, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });

  const notifications = data?.pages?.flatMap((p) => p.notifications || p.data || []) || [];

  const onRefresh = useCallback(async () => { setRefreshing(true); await refetch(); setRefreshing(false); }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity onPress={() => !item.isRead && markMutation.mutate(item._id)} className={`flex-row gap-3 px-4 py-4 border-b border-gray-100 ${item.isRead ? 'bg-white' : 'bg-gray-50'}`} activeOpacity={0.7}>
      <View className={`w-10 h-10 rounded-full items-center justify-center ${item.isRead ? 'bg-gray-100' : 'bg-black'}`}>
        <Ionicons name={TYPE_ICON[item.type] || 'notifications-outline'} size={18} color={item.isRead ? '#6B7280' : '#fff'} />
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-start justify-between">
          <Text className={`text-sm flex-1 pr-2 ${item.isRead ? 'text-gray-600' : 'font-semibold text-gray-900'}`}>{item.title}</Text>
          <TouchableOpacity onPress={() => deleteMutation.mutate(item._id)}><Ionicons name="close" size={16} color="#D1D5DB" /></TouchableOpacity>
        </View>
        <Text className="text-gray-400 text-sm" numberOfLines={2}>{item.body || item.message}</Text>
        <Text className="text-gray-300 text-xs">{new Date(item.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) return <View className="flex-1 bg-white items-center justify-center"><ActivityIndicator size="large" color="#000" /></View>;

  return (
    <View className="flex-1 bg-white">
      <View style={{ paddingTop: insets.top + 16 }} className="flex-row items-center justify-between px-4 pb-4 border-b border-gray-100">
        <Text className="text-2xl font-bold text-gray-900">Notifications</Text>
        {notifications.some((n) => !n.isRead) && (
          <TouchableOpacity onPress={() => markAllMutation.mutate()}><Text className="text-gray-500 text-sm">Mark all read</Text></TouchableOpacity>
        )}
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReached={() => hasNextPage && fetchNextPage()}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={<EmptyState icon="notifications-outline" title="No notifications" message="You're all caught up!" />}
        ListFooterComponent={isFetchingNextPage ? <ActivityIndicator style={{ margin: 16 }} color="#000" /> : null}
      />
    </View>
  );
}
