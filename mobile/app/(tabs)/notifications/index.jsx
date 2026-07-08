import { useState, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, ActivityIndicator,
  RefreshControl, TextInput, Alert, Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  getNotifications, markAllRead, markRead,
  deleteNotification, deleteAllNotifications,
} from '../../../lib/api/notificationApi';
import { showToast } from '../../../components/Toast';

// ─── Constants ───────────────────────────────────────────────────────────────

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Orders', value: 'order' },
  { label: 'Payments', value: 'payment' },
  { label: 'Promos', value: 'promo' },
  { label: 'Account', value: 'account' },
  { label: 'Wishlist', value: 'wishlist' },
  { label: 'System', value: 'system' },
];

const TYPE_CONFIG = {
  order:   { icon: 'shopping-bag',   bg: '#EFF6FF', color: '#3B82F6', unreadBg: '#DBEAFE' },
  promo:   { icon: 'local-offer',    bg: '#FDF4FF', color: '#A855F7', unreadBg: '#F3E8FF' },
  system:  { icon: 'info',           bg: '#F0FDF4', color: '#22C55E', unreadBg: '#DCFCE7' },
  review:  { icon: 'star',           bg: '#FFFBEB', color: '#F59E0B', unreadBg: '#FEF3C7' },
  payment: { icon: 'credit-card',    bg: '#F0FDF4', color: '#10B981', unreadBg: '#D1FAE5' },
  account: { icon: 'person',         bg: '#F8FAFC', color: '#64748B', unreadBg: '#F1F5F9' },
  wishlist:{ icon: 'favorite',       bg: '#FFF1F2', color: '#F43F5E', unreadBg: '#FFE4E6' },
  cart:    { icon: 'shopping-cart',  bg: '#FFF7ED', color: '#F97316', unreadBg: '#FFEDD5' },
  offer:   { icon: 'percent',        bg: '#FDF4FF', color: '#A855F7', unreadBg: '#F3E8FF' },
};

const DEFAULT_CONFIG = { icon: 'notifications', bg: '#F3F4F6', color: '#6B7280', unreadBg: '#E5E7EB' };

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function navigateFromNotif(notif) {
  const ref = notif.referenceType;
  const id = notif.referenceId;
  if (ref === 'order' && id) router.push({ pathname: '/order-detail', params: { orderId: id } });
  else if (ref === 'product' && id) router.push(`/product/${notif.data?.productSlug || id}`);
  else if (ref === 'cart') router.push('/(tabs)/cart');
  else if (ref === 'wishlist') router.push('/profile/wishlist');
  else if (ref === 'account') router.push('/(tabs)/profile');
}

// ─── Skeleton loader ─────────────────────────────────────────────────────────

function SkeletonItem() {
  const pulse = useRef(new Animated.Value(0.4)).current;
  Animated.loop(
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.4, duration: 900, useNativeDriver: true }),
    ])
  ).start();

  return (
    <Animated.View style={{ opacity: pulse }} className="flex-row items-start gap-3 px-4 py-4 border-b border-gray-100">
      <View className="w-11 h-11 rounded-full bg-gray-200" />
      <View className="flex-1 gap-2 pt-1">
        <View className="h-3.5 bg-gray-200 rounded-full w-40" />
        <View className="h-3 bg-gray-200 rounded-full" />
        <View className="h-3 bg-gray-200 rounded-full w-24" />
        <View className="h-2.5 bg-gray-200 rounded-full w-16 mt-1" />
      </View>
    </Animated.View>
  );
}

// ─── Notification item ────────────────────────────────────────────────────────

function NotificationItem({ item, onRead, onDelete }) {
  const cfg = TYPE_CONFIG[item.type] || DEFAULT_CONFIG;
  const isUnread = !item.isRead;

  return (
    <TouchableOpacity
      onPress={() => { onRead(item); navigateFromNotif(item); }}
      activeOpacity={0.75}
      style={{ backgroundColor: isUnread ? '#FAFAFA' : '#FFFFFF' }}
      className="flex-row items-start gap-3 px-4 py-4 border-b border-gray-100"
    >
      {/* Type icon */}
      <View
        style={{ backgroundColor: isUnread ? cfg.unreadBg : cfg.bg, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
      >
        <MaterialIcons name={cfg.icon} size={20} color={isUnread ? cfg.color : '#9CA3AF'} />
      </View>

      {/* Content */}
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-start justify-between">
          <Text
            className={`text-sm flex-1 pr-2 leading-snug ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          <TouchableOpacity
            onPress={() => onDelete(item.notificationId)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons name="close" size={16} color="#D1D5DB" />
          </TouchableOpacity>
        </View>
        <Text className="text-gray-500 text-sm leading-5" numberOfLines={2}>
          {item.body}
        </Text>
        <View className="flex-row items-center gap-1.5 mt-1">
          {isUnread && (
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: cfg.color }} />
          )}
          <Text className="text-gray-400 text-xs">{timeAgo(item.createdAt)}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Filter tab ──────────────────────────────────────────────────────────────

function FilterTab({ label, active, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className={`px-4 py-1.5 rounded-full mr-2 ${active ? 'bg-black' : 'bg-gray-100'}`}
    >
      <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-gray-500'}`}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [activeFilter, setActiveFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const queryKey = ['notifications', activeFilter, search];

  const {
    data, fetchNextPage, hasNextPage, isFetchingNextPage,
    isLoading, isError, refetch,
  } = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => getNotifications({
      cursor: pageParam,
      limit: 20,
      ...(activeFilter && { type: activeFilter }),
      ...(search && { q: search }),
    }),
    getNextPageParam: (last) => last?.nextCursor || undefined,
    initialPageParam: undefined,
    staleTime: 30 * 1000,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['notifications'] });
    qc.invalidateQueries({ queryKey: ['notif-count'] });
  };

  const markAllMutation = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => { invalidate(); showToast('All notifications marked as read'); },
  });

  const markMutation = useMutation({
    mutationFn: (notificationId) => markRead(notificationId),
    onSuccess: () => invalidate(),
  });

  const deleteMutation = useMutation({
    mutationFn: (notificationId) => deleteNotification(notificationId),
    onSuccess: () => { invalidate(); },
    onError: () => showToast('Could not delete notification', 'error'),
  });

  const deleteAllMutation = useMutation({
    mutationFn: deleteAllNotifications,
    onSuccess: () => { invalidate(); showToast('All notifications cleared'); },
    onError: () => showToast('Could not clear notifications', 'error'),
  });

  const notifications = data?.pages?.flatMap((p) => p.notifications || []) || [];
  const hasUnread = notifications.some((n) => !n.isRead);
  const hasAny = notifications.length > 0;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleRead = useCallback((item) => {
    if (!item.isRead) markMutation.mutate(item.notificationId);
  }, [markMutation]);

  const handleDelete = useCallback((notificationId) => {
    deleteMutation.mutate(notificationId);
  }, [deleteMutation]);

  const handleDeleteAll = () => {
    Alert.alert(
      'Clear All Notifications',
      'This will permanently delete all your notifications. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: () => deleteAllMutation.mutate() },
      ]
    );
  };

  const submitSearch = () => {
    setSearch(searchInput.trim());
  };

  const clearSearch = () => {
    setSearch('');
    setSearchInput('');
    setShowSearch(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const renderItem = useCallback(({ item }) => (
    <NotificationItem item={item} onRead={handleRead} onDelete={handleDelete} />
  ), [handleRead, handleDelete]);

  const ListEmpty = () => {
    if (isLoading) return null;
    if (isError) {
      return (
        <View className="flex-1 items-center justify-center py-24 px-8">
          <MaterialIcons name="wifi-off" size={56} color="#D1D5DB" />
          <Text className="text-gray-900 font-bold text-lg mt-4 text-center">Couldn't Load Notifications</Text>
          <Text className="text-gray-400 text-sm text-center mt-1">Check your connection and try again.</Text>
          <TouchableOpacity onPress={() => refetch()} className="mt-5 bg-black rounded-xl px-6 py-3">
            <Text className="text-white font-bold">Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <View className="flex-1 items-center justify-center py-24 px-8">
        <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center mb-4">
          <MaterialIcons name="notifications-none" size={40} color="#D1D5DB" />
        </View>
        <Text className="text-gray-900 font-bold text-lg text-center">
          {search ? 'No results found' : activeFilter ? `No ${activeFilter} notifications` : "You're all caught up!"}
        </Text>
        <Text className="text-gray-400 text-sm text-center mt-1">
          {search ? `Nothing matched "${search}"` : "We'll notify you when something new arrives."}
        </Text>
        {(search || activeFilter) && (
          <TouchableOpacity
            onPress={() => { setSearch(''); setSearchInput(''); setActiveFilter(''); }}
            className="mt-4 bg-gray-100 rounded-xl px-5 py-2.5"
          >
            <Text className="text-gray-700 font-semibold text-sm">Clear Filters</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const ListFooter = () => {
    if (isFetchingNextPage) {
      return <ActivityIndicator color="#000" style={{ paddingVertical: 20 }} />;
    }
    if (!isLoading && !hasNextPage && hasAny) {
      return (
        <Text className="text-gray-300 text-xs text-center py-6">
          You've seen all notifications
        </Text>
      );
    }
    return null;
  };

  return (
    <View className="flex-1 bg-white">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={{ paddingTop: insets.top + 12 }} className="bg-white border-b border-gray-100">
        <View className="flex-row items-center justify-between px-4 pb-3">
          {showSearch ? (
            /* Search mode header */
            <View className="flex-1 flex-row items-center gap-2">
              <View className="flex-1 flex-row items-center bg-gray-100 rounded-xl px-3 gap-2">
                <MaterialIcons name="search" size={18} color="#9CA3AF" />
                <TextInput
                  className="flex-1 py-2.5 text-gray-900 text-sm"
                  placeholder="Search notifications..."
                  placeholderTextColor="#9CA3AF"
                  value={searchInput}
                  onChangeText={setSearchInput}
                  onSubmitEditing={submitSearch}
                  returnKeyType="search"
                  autoFocus
                />
                {searchInput.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchInput('')}>
                    <MaterialIcons name="close" size={16} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity onPress={clearSearch}>
                <Text className="text-gray-500 text-sm font-medium">Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            /* Normal header */
            <>
              <Text className="text-xl font-bold text-gray-900">Notifications</Text>
              <View className="flex-row items-center gap-1">
                <TouchableOpacity
                  onPress={() => setShowSearch(true)}
                  className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <MaterialIcons name="search" size={18} color="#374151" />
                </TouchableOpacity>
                {hasUnread && (
                  <TouchableOpacity
                    onPress={() => markAllMutation.mutate()}
                    disabled={markAllMutation.isPending}
                    className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    {markAllMutation.isPending
                      ? <ActivityIndicator size="small" color="#000" />
                      : <MaterialIcons name="done-all" size={18} color="#374151" />}
                  </TouchableOpacity>
                )}
                {hasAny && (
                  <TouchableOpacity
                    onPress={handleDeleteAll}
                    disabled={deleteAllMutation.isPending}
                    className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    {deleteAllMutation.isPending
                      ? <ActivityIndicator size="small" color="#EF4444" />
                      : <MaterialIcons name="delete-outline" size={18} color="#EF4444" />}
                  </TouchableOpacity>
                )}
              </View>
            </>
          )}
        </View>

        {/* ── Filter tabs ──────────────────────────────────────────────────── */}
        {!showSearch && (
          <FlatList
            data={FILTERS}
            horizontal
            keyExtractor={(f) => f.value}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 0 }}
            renderItem={({ item: f }) => (
              <FilterTab
                label={f.label}
                active={activeFilter === f.value}
                onPress={() => setActiveFilter(f.value)}
              />
            )}
          />
        )}
      </View>

      {/* ── Content ──────────────────────────────────────────────────────────── */}
      {isLoading ? (
        /* Skeleton loading */
        <View>
          {[1, 2, 3, 4, 5, 6].map((k) => <SkeletonItem key={k} />)}
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.notificationId}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#000"
            />
          }
          onEndReached={() => hasNextPage && fetchNextPage()}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<ListEmpty />}
          ListFooterComponent={<ListFooter />}
          contentContainerStyle={notifications.length === 0 ? { flex: 1 } : undefined}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          windowSize={10}
        />
      )}
    </View>
  );
}
