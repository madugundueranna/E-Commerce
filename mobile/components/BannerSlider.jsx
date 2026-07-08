import { useRef, useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;
const CARD_HEIGHT = 196;
const SPACER_WIDTH = (SCREEN_WIDTH - CARD_WIDTH) / 2;
const GAP = 16;

const BANNERS = [
  {
    id: '1',
    tagIcon: 'local-offer',
    tag: 'Weekend Flash Sale',
    title: 'Up to 40% Off\nTop Brands!',
    cta: 'Shop Now',
    bg: '#0F0F0F',
    bgAccent: '#252525',
    textColor: '#FFFFFF',
    ctaBg: '#FFFFFF',
    ctaText: '#000000',
    route: '/search',
    bubbles: [
      { size: 76, top: 28, right: 20,  bg: 'rgba(255,255,255,0.13)', border: 'rgba(255,255,255,0.22)', shadow: '#000000', icon: 'local-offer',   iconSize: 30, iconColor: '#fff' },
      { size: 48, top:  8, right: 82,  bg: 'rgba(255,255,255,0.09)', border: 'rgba(255,255,255,0.16)', shadow: '#000000', icon: 'shopping-bag',  iconSize: 20, iconColor: '#fff' },
      { size: 34, top: 116, right: 22, bg: 'rgba(255,255,255,0.11)', border: 'rgba(255,255,255,0.18)', shadow: '#000000', icon: 'percent',       iconSize: 15, iconColor: '#fff' },
      { size: 22, top:  68, right: 106,bg: 'rgba(255,255,255,0.18)', border: 'rgba(255,255,255,0.28)', shadow: '#000000', icon: null },
      { size: 14, top: 148, right: 70, bg: 'rgba(255,255,255,0.22)', border: 'rgba(255,255,255,0.30)', shadow: '#000000', icon: null },
    ],
  },
  {
    id: '2',
    tagIcon: 'auto-awesome',
    tag: 'New Arrivals',
    title: 'Fresh Styles\nJust Landed',
    cta: 'Explore Now',
    bg: '#1A1035',
    bgAccent: '#2D1B69',
    textColor: '#FFFFFF',
    ctaBg: '#A78BFA',
    ctaText: '#FFFFFF',
    route: '/search',
    bubbles: [
      { size: 76, top: 28, right: 20,  bg: 'rgba(167,139,250,0.22)', border: 'rgba(167,139,250,0.35)', shadow: '#1A1035', icon: 'auto-awesome',  iconSize: 30, iconColor: '#E9D5FF' },
      { size: 48, top:  8, right: 82,  bg: 'rgba(167,139,250,0.15)', border: 'rgba(167,139,250,0.25)', shadow: '#1A1035', icon: 'diamond',        iconSize: 20, iconColor: '#DDD6FE' },
      { size: 34, top: 116, right: 22, bg: 'rgba(167,139,250,0.18)', border: 'rgba(167,139,250,0.28)', shadow: '#1A1035', icon: 'favorite',       iconSize: 15, iconColor: '#C4B5FD' },
      { size: 22, top:  68, right: 106,bg: 'rgba(167,139,250,0.25)', border: 'rgba(167,139,250,0.38)', shadow: '#1A1035', icon: null },
      { size: 14, top: 148, right: 70, bg: 'rgba(167,139,250,0.30)', border: 'rgba(167,139,250,0.42)', shadow: '#1A1035', icon: null },
    ],
  },
  {
    id: '3',
    tagIcon: 'local-shipping',
    tag: 'Free Shipping',
    title: 'Orders Above\n₹999 Free Delivery',
    cta: 'Start Shopping',
    bg: '#052E16',
    bgAccent: '#166534',
    textColor: '#FFFFFF',
    ctaBg: '#4ADE80',
    ctaText: '#052E16',
    route: '/search',
    bubbles: [
      { size: 76, top: 28, right: 20,  bg: 'rgba(74,222,128,0.20)', border: 'rgba(74,222,128,0.33)', shadow: '#052E16', icon: 'local-shipping',  iconSize: 30, iconColor: '#BBF7D0' },
      { size: 48, top:  8, right: 82,  bg: 'rgba(74,222,128,0.14)', border: 'rgba(74,222,128,0.24)', shadow: '#052E16', icon: 'location-on',     iconSize: 20, iconColor: '#86EFAC' },
      { size: 34, top: 116, right: 22, bg: 'rgba(74,222,128,0.17)', border: 'rgba(74,222,128,0.27)', shadow: '#052E16', icon: 'check-circle',    iconSize: 15, iconColor: '#4ADE80' },
      { size: 22, top:  68, right: 106,bg: 'rgba(74,222,128,0.24)', border: 'rgba(74,222,128,0.36)', shadow: '#052E16', icon: null },
      { size: 14, top: 148, right: 70, bg: 'rgba(74,222,128,0.28)', border: 'rgba(74,222,128,0.40)', shadow: '#052E16', icon: null },
    ],
  },
  {
    id: '4',
    tagIcon: 'bolt',
    tag: 'Today Only',
    title: 'Flash Sale\nHurry Up!',
    cta: 'Grab It',
    bg: '#431407',
    bgAccent: '#7C2D12',
    textColor: '#FFFFFF',
    ctaBg: '#FB923C',
    ctaText: '#431407',
    route: '/search',
    bubbles: [
      { size: 76, top: 28, right: 20,  bg: 'rgba(251,146,60,0.22)', border: 'rgba(251,146,60,0.35)', shadow: '#431407', icon: 'bolt',            iconSize: 30, iconColor: '#FED7AA' },
      { size: 48, top:  8, right: 82,  bg: 'rgba(251,146,60,0.15)', border: 'rgba(251,146,60,0.25)', shadow: '#431407', icon: 'timer',           iconSize: 20, iconColor: '#FDBA74' },
      { size: 34, top: 116, right: 22, bg: 'rgba(251,146,60,0.18)', border: 'rgba(251,146,60,0.28)', shadow: '#431407', icon: 'local-fire-department', iconSize: 15, iconColor: '#FB923C' },
      { size: 22, top:  68, right: 106,bg: 'rgba(251,146,60,0.25)', border: 'rgba(251,146,60,0.38)', shadow: '#431407', icon: null },
      { size: 14, top: 148, right: 70, bg: 'rgba(251,146,60,0.30)', border: 'rgba(251,146,60,0.42)', shadow: '#431407', icon: null },
    ],
  },
  {
    id: '5',
    tagIcon: 'workspace-premium',
    tag: 'Premium Collection',
    title: 'Exclusive Deals\nFor Members',
    cta: 'View Deals',
    bg: '#1C1100',
    bgAccent: '#3B2A00',
    textColor: '#FFFFFF',
    ctaBg: '#FBBF24',
    ctaText: '#1C1100',
    route: '/search',
    bubbles: [
      { size: 76, top: 28, right: 20,  bg: 'rgba(251,191,36,0.22)', border: 'rgba(251,191,36,0.35)', shadow: '#1C1100', icon: 'workspace-premium', iconSize: 30, iconColor: '#FEF3C7' },
      { size: 48, top:  8, right: 82,  bg: 'rgba(251,191,36,0.15)', border: 'rgba(251,191,36,0.25)', shadow: '#1C1100', icon: 'diamond',           iconSize: 20, iconColor: '#FDE68A' },
      { size: 34, top: 116, right: 22, bg: 'rgba(251,191,36,0.18)', border: 'rgba(251,191,36,0.28)', shadow: '#1C1100', icon: 'star',              iconSize: 15, iconColor: '#FBBF24' },
      { size: 22, top:  68, right: 106,bg: 'rgba(251,191,36,0.25)', border: 'rgba(251,191,36,0.38)', shadow: '#1C1100', icon: null },
      { size: 14, top: 148, right: 70, bg: 'rgba(251,191,36,0.30)', border: 'rgba(251,191,36,0.42)', shadow: '#1C1100', icon: null },
    ],
  },
];

function Bubble({ b }) {
  const highlightSize = Math.floor(b.size * 0.28);
  return (
    <View
      style={{
        position: 'absolute',
        top: b.top,
        right: b.right,
        width: b.size,
        height: b.size,
        borderRadius: b.size / 2,
        backgroundColor: b.bg,
        borderWidth: 1.2,
        borderColor: b.border,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: b.shadow,
        shadowOffset: { width: 0, height: b.size * 0.06 },
        shadowOpacity: 0.55,
        shadowRadius: b.size * 0.15,
        elevation: Math.floor(b.size * 0.14),
      }}
    >
      {b.icon && (
        <MaterialIcons name={b.icon} size={b.iconSize} color={b.iconColor} />
      )}
      {/* Top-left glass highlight — simulates spherical light reflection */}
      <View
        style={{
          position: 'absolute',
          top: b.size * 0.1,
          left: b.size * 0.13,
          width: highlightSize,
          height: highlightSize,
          borderRadius: highlightSize / 2,
          backgroundColor: 'rgba(255,255,255,0.28)',
        }}
      />
    </View>
  );
}

export default function BannerSlider() {
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatRef = useRef(null);
  const currentIndex = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const autoTimer = useRef(null);

  const scrollTo = useCallback((index) => {
    flatRef.current?.scrollToOffset({ offset: index * (CARD_WIDTH + GAP), animated: true });
  }, []);

  const startAuto = useCallback(() => {
    autoTimer.current = setInterval(() => {
      const next = (currentIndex.current + 1) % BANNERS.length;
      currentIndex.current = next;
      setActiveIndex(next);
      scrollTo(next);
    }, 3200);
  }, [scrollTo]);

  useEffect(() => {
    startAuto();
    return () => clearInterval(autoTimer.current);
  }, [startAuto]);

  const onScrollBegin = () => clearInterval(autoTimer.current);

  const onMomentumEnd = (e) => {
    const offset = e.nativeEvent.contentOffset.x;
    const index = Math.round(offset / (CARD_WIDTH + GAP));
    const clamped = Math.max(0, Math.min(index, BANNERS.length - 1));
    currentIndex.current = clamped;
    setActiveIndex(clamped);
    clearInterval(autoTimer.current);
    startAuto();
  };

  return (
    <View style={{ marginTop: 16 }}>
      <Animated.FlatList
        ref={flatRef}
        data={BANNERS}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + GAP}
        decelerationRate="fast"
        bounces={false}
        onScrollBeginDrag={onScrollBegin}
        onMomentumScrollEnd={onMomentumEnd}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: SPACER_WIDTH }}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        renderItem={({ item, index }) => {
          const inputRange = [
            (index - 1) * (CARD_WIDTH + GAP),
            index * (CARD_WIDTH + GAP),
            (index + 1) * (CARD_WIDTH + GAP),
          ];

          const rotateY = scrollX.interpolate({
            inputRange,
            outputRange: ['-26deg', '0deg', '26deg'],
            extrapolate: 'clamp',
          });
          const scale = scrollX.interpolate({
            inputRange,
            outputRange: [0.87, 1, 0.87],
            extrapolate: 'clamp',
          });
          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.6, 1, 0.6],
            extrapolate: 'clamp',
          });
          const translateY = scrollX.interpolate({
            inputRange,
            outputRange: [12, 0, 12],
            extrapolate: 'clamp',
          });

          return (
            <Animated.View
              style={{
                width: CARD_WIDTH,
                height: CARD_HEIGHT,
                transform: [{ perspective: 900 }, { rotateY }, { scale }, { translateY }],
                opacity,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => router.push(item.route)}
                style={{ flex: 1, borderRadius: 26 }}
              >
                {/* Clipped background layer */}
                <View
                  style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    borderRadius: 26,
                    overflow: 'hidden',
                    backgroundColor: item.bg,
                  }}
                >
                  {/* Bottom gradient tone */}
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 0, left: 0, right: 0,
                      height: '55%',
                      backgroundColor: item.bgAccent,
                      opacity: 0.6,
                    }}
                  />
                  {/* Soft radial glow behind bubbles */}
                  <View
                    style={{
                      position: 'absolute',
                      right: -30,
                      top: -20,
                      width: 180,
                      height: 180,
                      borderRadius: 90,
                      backgroundColor: 'rgba(255,255,255,0.04)',
                    }}
                  />
                </View>

                {/* 3D Bubble cluster — rendered on top, outside overflow:hidden */}
                {item.bubbles.map((b, bi) => (
                  <Bubble key={bi} b={b} />
                ))}

                {/* Text content */}
                <View
                  style={{
                    position: 'absolute',
                    top: 0, left: 0, bottom: 0,
                    width: CARD_WIDTH * 0.56,
                    padding: 20,
                    justifyContent: 'space-between',
                  }}
                >
                  <View>
                    {/* Tag pill */}
                    <View
                      style={{
                        alignSelf: 'flex-start',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        backgroundColor: 'rgba(255,255,255,0.14)',
                        borderWidth: 1,
                        borderColor: 'rgba(255,255,255,0.20)',
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 100,
                        marginBottom: 10,
                      }}
                    >
                      <MaterialIcons name={item.tagIcon} size={11} color="#fff" />
                      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '600' }}>{item.tag}</Text>
                    </View>
                    <Text style={{ color: item.textColor, fontSize: 19, fontWeight: '800', lineHeight: 25 }}>
                      {item.title}
                    </Text>
                  </View>

                  {/* CTA pill */}
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      backgroundColor: item.ctaBg,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 100,
                      shadowColor: item.ctaBg,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.5,
                      shadowRadius: 8,
                      elevation: 6,
                    }}
                  >
                    <Text style={{ color: item.ctaText, fontSize: 12, fontWeight: '700' }}>{item.cta} →</Text>
                  </View>
                </View>
              </TouchableOpacity>
            </Animated.View>
          );
        }}
      />

      {/* Indicator dots */}
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 14, gap: 6 }}>
        {BANNERS.map((banner, i) => (
          <TouchableOpacity
            key={banner.id}
            onPress={() => {
              clearInterval(autoTimer.current);
              currentIndex.current = i;
              setActiveIndex(i);
              scrollTo(i);
              startAuto();
            }}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          >
            <View
              style={{
                height: 6,
                width: activeIndex === i ? 22 : 6,
                borderRadius: 3,
                backgroundColor: activeIndex === i ? '#111827' : '#D1D5DB',
              }}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
