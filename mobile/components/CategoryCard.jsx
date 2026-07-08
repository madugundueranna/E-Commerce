import { Dimensions, Pressable, View, Text } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const CARD_WIDTH = Math.round(SCREEN_WIDTH * 0.42);
export const CARD_HEIGHT = Math.round(CARD_WIDTH * 1.28);

// Simulated bottom-to-top gradient using stacked semi-transparent layers
const GRAD = [
  { h: '75%', o: 0.03 },
  { h: '55%', o: 0.09 },
  { h: '38%', o: 0.22 },
  { h: '22%', o: 0.48 },
  { h: '10%', o: 0.68 },
];

const SPRING = { damping: 22, stiffness: 220, mass: 0.7 };

export default function CategoryCard({ category, onPress, width = CARD_WIDTH, height = CARD_HEIGHT }) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { scale.value = withSpring(0.95, SPRING); }}
      onPressOut={() => { scale.value = withSpring(1, SPRING); }}
      accessibilityRole="button"
      accessibilityLabel={category.name}
    >
      <Animated.View
        style={[
          {
            width,
            height,
            borderRadius: 20,
            overflow: 'hidden',
            backgroundColor: '#E5E7EB',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.13,
            shadowRadius: 14,
            elevation: 7,
          },
          animStyle,
        ]}
      >
        {/* Full-bleed category image */}
        {category.image ? (
          <Image
            source={{ uri: category.image }}
            style={{ width, height }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={250}
          />
        ) : (
          <View
            style={{
              width,
              height,
              backgroundColor: '#D1D5DB',
            }}
          />
        )}

        {/* Simulated gradient overlay (bottom-to-top) */}
        {GRAD.map(({ h, o }, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: h,
              backgroundColor: `rgba(0,0,0,${o})`,
            }}
            pointerEvents="none"
          />
        ))}

        {/* Text content anchored at bottom */}
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            paddingHorizontal: 13,
            paddingBottom: 13,
            paddingTop: 6,
          }}
          pointerEvents="none"
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 14,
              fontWeight: '700',
              lineHeight: 19,
              letterSpacing: 0.15,
              textShadowColor: 'rgba(0,0,0,0.45)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 5,
            }}
            numberOfLines={2}
          >
            {category.name}
          </Text>
          {category.productCount > 0 ? (
            <Text
              style={{
                color: 'rgba(255,255,255,0.78)',
                fontSize: 11,
                fontWeight: '500',
                marginTop: 2,
                textShadowColor: 'rgba(0,0,0,0.35)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 4,
              }}
              numberOfLines={1}
            >
              {category.productCount > 100
                ? `${Math.floor(category.productCount / 100) * 100}+ Products`
                : `${category.productCount} Products`}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}
