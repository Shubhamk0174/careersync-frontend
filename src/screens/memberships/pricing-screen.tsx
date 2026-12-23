import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { membershipsApi } from '@/api/catalog';
import { ApiClientError } from '@/api/client';
import type { MembershipPlanItem } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ScreenHeader } from '@/components/screen-header';
import { PricingPlansSkeleton } from '@/components/skeleton';
import { ErrorState } from '@/components/state-view';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function formatPrice(plan: MembershipPlanItem): { amount: string; period: string } {
  if (plan.priceInrPaise === 0) {
    return { amount: '₹0', period: 'Free forever' };
  }
  const suffixMap: Record<MembershipPlanItem['billingInterval'], string> = {
    NONE: '',
    MONTHLY: '/ month',
    QUARTERLY: '/ quarter',
    YEARLY: '/ year',
    ONE_TIME: 'one-time',
  };
  return {
    amount: `₹${plan.priceInr.toLocaleString('en-IN')}`,
    period: suffixMap[plan.billingInterval] ?? '',
  };
}

export function PricingScreen({ isTab = false }: { isTab?: boolean } = {}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState<MembershipPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    membershipsApi
      .listPlans()
      .then((data) => {
        if (!cancelled) {
          setPlans(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError ? err.message : 'Could not load membership plans.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadPlans = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  const hasDraftPricing = plans.some((p) => !p.pricingFinalized);

  return (
    <View style={[styles.root, { backgroundColor: theme.background, paddingTop: isTab ? 0 : insets.top }]}>
      {!isTab ? (
        <ScreenHeader
          title="Membership Plans"
          subtitle="Unlock Personal Road Map"
        />
      ) : null}

      <ScrollView
        contentInsetAdjustmentBehavior={isTab ? 'automatic' : undefined}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: isTab ? insets.top + Spacing.xl : Spacing.lg,
            paddingBottom: Math.max(insets.bottom, Spacing.base) + (isTab ? Spacing.xxl : Spacing.xl),
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View style={styles.intro}>
            <ThemedText variant={isTab ? 'hero' : 'title'}>
              {isTab ? 'Upgrade' : 'Choose your plan'}
            </ThemedText>
            <ThemedText variant="subhead" themeColor="textSecondary">
              Explore Higher Education and Career Options for free. Upgrade anytime to unlock your
              Personal Road Map.
            </ThemedText>
          </View>

          {loading ? (
            <PricingPlansSkeleton count={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadPlans} />
          ) : (
            <View style={styles.planList}>
              {plans.map((plan) => {
                const { amount, period } = formatPrice(plan);
                const isFeatured = plan.isRecommended;
                const borderColor = isFeatured
                  ? theme.primary
                  : plan.isCurrentPlan
                    ? theme.borderStrong
                    : theme.border;

                return (
                  <View
                    key={plan.id}
                    style={[
                      styles.planCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor,
                        borderWidth: isFeatured ? 1.5 : StyleSheet.hairlineWidth,
                      },
                    ]}>
                    <View style={styles.planTop}>
                      <View style={styles.flex1}>
                        <View style={styles.nameRow}>
                          <ThemedText variant="headline">{plan.name}</ThemedText>
                          {isFeatured ? (
                            <View style={[styles.badge, { backgroundColor: theme.primaryTint }]}>
                              <ThemedText variant="caption" style={{ color: theme.primary }}>
                                Recommended
                              </ThemedText>
                            </View>
                          ) : null}
                          {plan.isCurrentPlan ? (
                            <View style={[styles.badge, { backgroundColor: theme.surfaceMuted }]}>
                              <ThemedText variant="caption" themeColor="textSecondary">
                                Current
                              </ThemedText>
                            </View>
                          ) : null}
                        </View>
                        <ThemedText variant="subhead" themeColor="textSecondary">
                          {plan.tagline}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.priceRow}>
                      <ThemedText variant="hero" style={styles.tabular}>
                        {amount}
                      </ThemedText>
                      {period ? (
                        <ThemedText variant="subhead" themeColor="textSecondary">
                          {period}
                        </ThemedText>
                      ) : null}
                    </View>

                    <View style={[styles.divider, { borderTopColor: theme.border }]}>
                      {plan.features.map((feat) => (
                        <View key={feat.featureKey} style={styles.featureRow}>
                          <AppIcon
                            name={feat.isIncluded ? 'check-circle' : 'minus'}
                            size={18}
                            color={feat.isIncluded ? theme.primary : theme.textMuted}
                          />
                          <ThemedText
                            variant="subhead"
                            themeColor={feat.isIncluded ? 'text' : 'textMuted'}
                            style={styles.flex1}>
                            {feat.label}
                            {feat.limitValue ? ` (${feat.limitValue})` : ''}
                          </ThemedText>
                        </View>
                      ))}
                    </View>

                    <Button
                      title={
                        plan.isCurrentPlan
                          ? 'Your current plan'
                          : plan.tier === 'FREE'
                            ? 'Included by default'
                            : 'Checkout opening soon'
                      }
                      variant={isFeatured && !plan.isCurrentPlan ? 'primary' : 'outline'}
                      disabled
                      haptic={false}
                    />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.lg,
  },
  intro: { gap: Spacing.xs },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  planList: { gap: Spacing.base },
  planCard: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    gap: Spacing.base,
  },
  planTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.sm,
  },
  tabular: { fontVariant: ['tabular-nums'] },
  divider: {
    paddingTop: Spacing.base,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  flex1: { flex: 1 },
});
