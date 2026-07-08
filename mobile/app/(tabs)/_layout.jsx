import { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { View, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { getUnreadCount } from '../../lib/api/notificationApi';
import { getCart } from '../../lib/api/cartApi';
import useCartStore from '../../store/cartStore';

function TabIcon({ name, focused, label, badge }) {
  return (
    <View className="items-center gap-0.5 pt-1">
      <View className={`w-10 h-6 rounded-full items-center justify-center relative ${focused ? 'bg-black' : 'bg-transparent'}`}>
        <MaterialIcons name={name} size={20} color={focused ? '#fff' : '#9CA3AF'} />
        {badge > 0 && (
          <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 items-center justify-center">
            <Text className="text-white text-xs font-bold">{badge > 99 ? '9+' : badge}</Text>
          </View>
        )}
      </View>
      <Text className={`text-xs ${focused ? 'text-gray-900 font-semibold' : 'text-gray-400'}`}>{label}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const cartCount = useCartStore((s) => s.itemCount);
  const setItemCount = useCartStore((s) => s.setItemCount);

  const { data: unreadData } = useQuery({ queryKey: ['notif-count'], queryFn: getUnreadCount, refetchInterval: 60000 });
  const unreadCount = unreadData?.count || 0;

  const { data: cartData } = useQuery({ queryKey: ['cart'], queryFn: getCart, staleTime: 2 * 60 * 1000 });

  useEffect(() => {
    const cart = cartData?.cart || cartData;
    if (cart) setItemCount(cart.items?.length ?? 0);
  }, [cartData]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          height: 64 + insets.bottom,
          paddingBottom: insets.bottom + 4,
          paddingTop: 8,
          backgroundColor: '#fff',
          borderTopColor: '#F3F4F6',
          borderTopWidth: 1,
          elevation: 0,
          shadowOpacity: 0,
          zIndex: 100,
        },
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen name="home/index" options={{ title: 'Home', tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} label="Home" /> }} />
      <Tabs.Screen name="cart/index" options={{ title: 'Cart', tabBarIcon: ({ focused }) => <TabIcon name="shopping-bag" focused={focused} label="Cart" badge={cartCount} /> }} />
      <Tabs.Screen name="notifications/index" options={{ title: 'Alerts', tabBarIcon: ({ focused }) => <TabIcon name="notifications" focused={focused} label="Alerts" badge={unreadCount} /> }} />
      <Tabs.Screen name="profile/index" options={{ title: 'Profile', tabBarIcon: ({ focused }) => <TabIcon name="person" focused={focused} label="Profile" /> }} />
    </Tabs>
  );
}
