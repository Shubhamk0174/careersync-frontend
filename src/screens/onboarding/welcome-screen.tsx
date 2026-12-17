import { Image, type ImageSource } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

interface OnboardingSlide {
  id: string;
  title: string;
  subtitle: string;
  image: ImageSource;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'discover',
    title: 'Find direction early',
    subtitle: 'Explore career paths matched to your curiosity and strengths.',
    image: require('@/assets/images/onboarding-1.jpg'),
  },
  {
    id: 'board',
    title: 'Built for your board',
    subtitle: 'Guidance tailored to your class level and school board.',
    image: require('@/assets/images/onboarding-2.jpg'),
  },
  {
    id: 'roadmap',
    title: 'Move forward with clarity',
    subtitle: 'Turn early interests into clear milestones from school to college.',
    image: require('@/assets/images/onboarding-3.jpg'),
  },
];

const AnimatedFlatList = Animated.createAnimatedComponent(FlatList<OnboardingSlide>);

function PaginationDot({
  index,
  scrollX,
  pageWidth,
  activeColor,
  inactiveColor,
}: {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
  activeColor: string;
  inactiveColor: string;
}) {
  const reducedMotion = useReducedMotion();

  const dotStyle = useAnimatedStyle(() => {
    const safeWidth = pageWidth > 0 ? pageWidth : 1;
    const inputRange = [(index - 1) * safeWidth, index * safeWidth, (index + 1) * safeWidth];
    const width = reducedMotion
      ? scrollX.get() >= (index - 0.5) * safeWidth && scrollX.get() < (index + 0.5) * safeWidth
        ? 26
        : 8
      : interpolate(scrollX.get(), inputRange, [8, 26, 8], Extrapolation.CLAMP);

    const backgroundColor = interpolateColor(scrollX.get(), inputRange, [
      inactiveColor,
      activeColor,
      inactiveColor,
    ]);

    return {
      width,
      backgroundColor,
    };
  }, [index, pageWidth, activeColor, inactiveColor, reducedMotion]);

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

export function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { completeIntro } = useAuth();

  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useSharedValue(0);

  const pageWidth = Math.max(windowWidth, 320);
  const contentWidth = Math.min(pageWidth, MaxContentWidth);
  const illustrationSize = Math.min(contentWidth - Spacing.xxxl, 290);
  const isLastSlide = activeIndex === SLIDES.length - 1;

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIndex));
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
    }
  };

  const finishIntro = () => {
    completeIntro();
    router.push('/(onboarding)/role');
  };

  const handleNext = () => {
    if (isLastSlide) {
      finishIntro();
      return;
    }

    const nextIndex = activeIndex + 1;
    setActiveIndex(nextIndex);
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    if (process.env.EXPO_OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + Spacing.md,
            maxWidth: MaxContentWidth,
          },
        ]}>
        <View />
        {!isLastSlide ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            hitSlop={12}
            onPress={finishIntro}
            style={({ pressed }) => [styles.skipBtn, pressed && { opacity: 0.6 }]}>
            <ThemedText variant="subheadMedium" themeColor="textSecondary">
              Skip
            </ThemedText>
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      <AnimatedFlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: pageWidth,
          offset: pageWidth * index,
          index,
        })}
        style={styles.pager}
        renderItem={({ item }) => (
          <View style={[styles.slidePage, { width: pageWidth }]}>
            <View style={[styles.slideInner, { maxWidth: MaxContentWidth }]}>
              <View
                style={[
                  styles.artFrame,
                  {
                    width: illustrationSize,
                    height: illustrationSize,
                    backgroundColor: theme.background,
                  },
                ]}>
                <Image
                  source={item.image}
                  contentFit="contain"
                  transition={180}
                  style={styles.artImage}
                  accessibilityLabel={item.title}
                />
              </View>

              <View style={styles.copyBlock}>
                <ThemedText variant="title" style={styles.slideTitle}>
                  {item.title}
                </ThemedText>

                <ThemedText variant="body" themeColor="textSecondary" style={styles.slideSubtitle}>
                  {item.subtitle}
                </ThemedText>
              </View>
            </View>
          </View>
        )}
      />

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.lg,
            maxWidth: MaxContentWidth,
          },
        ]}>
        <View
          style={styles.dotsRow}
          accessible
          accessibilityLabel={`Page ${activeIndex + 1} of ${SLIDES.length}`}>
          {SLIDES.map((slide, index) => (
            <PaginationDot
              key={slide.id}
              index={index}
              scrollX={scrollX}
              pageWidth={pageWidth}
              activeColor={theme.primary}
              inactiveColor={theme.borderStrong}
            />
          ))}
        </View>

        <Button
          title={isLastSlide ? 'Get Started' : 'Next'}
          rightIcon="arrow-right"
          size="md"
          haptic={false}
          onPress={handleNext}
          style={styles.nextButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
  },
  skipBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  skipPlaceholder: {
    minHeight: 44,
  },
  pager: {
    flex: 1,
    width: '100%',
  },
  slidePage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideInner: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.base,
    gap: Spacing.xl,
  },
  artFrame: {
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
  copyBlock: {
    width: '100%',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  slideTitle: {
    textAlign: 'left',
  },
  slideSubtitle: {
    textAlign: 'left',
  },
  footer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.base,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dot: {
    height: 8,
    borderRadius: Radius.full,
  },
  nextButton: {
    minWidth: 124,
  },
});
