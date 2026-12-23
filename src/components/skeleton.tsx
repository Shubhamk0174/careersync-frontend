import { useEffect } from 'react';
import { type DimensionValue, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function SkeletonBlock({
  width = '100%',
  height = 16,
  borderRadius = Radius.sm,
}: {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
}) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(reducedMotion ? 0.72 : 0.45);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(opacity);
      opacity.set(0.72);
      return;
    }
    opacity.set(
      withRepeat(
        withTiming(1, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      )
    );
    return () => {
      cancelAnimation(opacity);
    };
  }, [opacity, reducedMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
  }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          borderRadius,
          borderCurve: borderRadius === Radius.full ? 'circular' : 'continuous',
          backgroundColor: theme.surfaceMuted,
        },
        animStyle,
      ]}
    />
  );
}

export function ExploreHubSkeleton() {
  const theme = useTheme();
  return (
    <View style={styles.cardStack}>
      {[0, 1, 2].map((idx) => (
        <View
          key={idx}
          style={[
            styles.pillarSkeleton,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <SkeletonBlock width={48} height={48} borderRadius={Radius.md} />
          <View style={styles.rowText}>
            <SkeletonBlock width="58%" height={18} />
            <SkeletonBlock width="84%" height={13} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function GroupedListSkeleton({ rows = 6 }: { rows?: number }) {
  const theme = useTheme();
  const widths: DimensionValue[] = ['68%', '54%', '76%', '62%', '70%', '48%'];

  return (
    <View
      style={[
        styles.group,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      {Array.from({ length: rows }, (_, idx) => (
        <View key={idx}>
          <View style={styles.groupRow}>
            <View style={styles.rowText}>
              <SkeletonBlock width={widths[idx % widths.length]} height={16} />
              <SkeletonBlock width="42%" height={12} />
            </View>
            <SkeletonBlock width={16} height={16} borderRadius={Radius.sm} />
          </View>
          {idx < rows - 1 ? (
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function FlatListRowsSkeleton({ rows = 6 }: { rows?: number }) {
  const theme = useTheme();
  const titleWidths: DimensionValue[] = ['78%', '64%', '82%', '56%', '74%', '68%'];

  return (
    <View style={styles.flatWrap}>
      {Array.from({ length: rows }, (_, idx) => (
        <View key={idx}>
          <View style={styles.flatRow}>
            <View style={styles.rowText}>
              <SkeletonBlock width={titleWidths[idx % titleWidths.length]} height={16} />
              <SkeletonBlock width="52%" height={12} />
            </View>
          </View>
          {idx < rows - 1 ? (
            <View style={[styles.flatDivider, { backgroundColor: theme.border }]} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function DetailPanelSkeleton() {
  const theme = useTheme();
  return (
    <View style={styles.detailStack}>
      <View
        style={[
          styles.detailPanel,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        <SkeletonBlock width="80%" height={26} />
        <View style={styles.badgeRow}>
          <SkeletonBlock width={64} height={24} borderRadius={Radius.full} />
          <SkeletonBlock width={108} height={24} borderRadius={Radius.full} />
          <SkeletonBlock width={92} height={24} borderRadius={Radius.full} />
        </View>
        <View style={[styles.detailDivider, { borderTopColor: theme.border }]}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.fieldGroup}>
              <SkeletonBlock width="28%" height={11} />
              <SkeletonBlock width={idx % 2 === 0 ? '90%' : '62%'} height={16} />
            </View>
          ))}
        </View>
      </View>
      <SkeletonBlock width="100%" height={48} borderRadius={Radius.md} />
    </View>
  );
}

export function PricingPlansSkeleton({ count = 3 }: { count?: number }) {
  const theme = useTheme();
  return (
    <View style={styles.cardStack}>
      {Array.from({ length: count }, (_, idx) => (
        <View
          key={idx}
          style={[
            styles.planSkeleton,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.fieldGroup}>
            <SkeletonBlock width="48%" height={20} />
            <SkeletonBlock width="82%" height={13} />
          </View>
          <SkeletonBlock width="34%" height={32} />
          <View style={[styles.detailDivider, { borderTopColor: theme.border }]}>
            <SkeletonBlock width="76%" height={14} />
            <SkeletonBlock width="68%" height={14} />
            <SkeletonBlock width="62%" height={14} />
          </View>
          <SkeletonBlock width="100%" height={48} borderRadius={Radius.md} />
        </View>
      ))}
    </View>
  );
}

export function CenteredCardSkeleton() {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.centeredCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <SkeletonBlock width={60} height={60} borderRadius={Radius.full} />
      <SkeletonBlock width="74%" height={24} />
      <SkeletonBlock width="90%" height={14} />
      <SkeletonBlock width="64%" height={14} />
      <SkeletonBlock width="100%" height={48} borderRadius={Radius.md} />
    </View>
  );
}

const styles = StyleSheet.create({
  cardStack: {
    gap: Spacing.md,
    width: '100%',
  },
  pillarSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    padding: Spacing.lg,
    minHeight: 88,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  group: {
    width: '100%',
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.base,
    minHeight: 60,
  },
  rowText: {
    flex: 1,
    gap: Spacing.xs + 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.base,
  },
  flatWrap: {
    width: '100%',
  },
  flatRow: {
    paddingVertical: Spacing.base,
    paddingHorizontal: Spacing.xs,
  },
  flatDivider: {
    height: StyleSheet.hairlineWidth,
  },
  detailStack: {
    width: '100%',
    gap: Spacing.lg,
  },
  detailPanel: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.base,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  detailDivider: {
    paddingTop: Spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
  },
  fieldGroup: {
    gap: Spacing.xs + 2,
  },
  planSkeleton: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.base,
  },
  centeredCard: {
    width: '100%',
    padding: Spacing.xl,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: Spacing.base,
  },
});
