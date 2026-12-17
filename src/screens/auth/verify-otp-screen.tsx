import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authApi } from '@/api/auth';
import { ApiClientError } from '@/api/client';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

const OTP_LENGTH = 6;

export function VerifyOtpScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { completeAuth } = useAuth();

  const params = useLocalSearchParams<{
    channel?: string;
    value?: string;
    maskedTarget?: string;
    resendAfter?: string;
  }>();

  const channel: 'phone' | 'email' = params.channel === 'email' ? 'email' : 'phone';
  const targetValue = typeof params.value === 'string' ? params.value : '';
  const maskedTarget =
    typeof params.maskedTarget === 'string' && params.maskedTarget.length > 0
      ? params.maskedTarget
      : targetValue;

  const initialCooldown = Number.parseInt(params.resendAfter ?? '60', 10);

  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(Number.isFinite(initialCooldown) ? initialCooldown : 60);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const lastSubmittedOtpRef = useRef<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const handleVerify = useCallback(
    async (codeToVerify: string) => {
      if (verifying || codeToVerify.length !== OTP_LENGTH || !targetValue) return;
      setVerifying(true);
      setErrorMsg(null);

      try {
        const authData =
          channel === 'phone'
            ? await authApi.verifyPhoneOtp(targetValue, codeToVerify)
            : await authApi.verifyEmailOtp(targetValue, codeToVerify);

        if (process.env.EXPO_OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }

        const nextState = await completeAuth(authData);
        if (nextState === 'needs_onboarding') {
          router.replace('/(onboarding)/student-profile');
        } else {
          router.replace('/(app)');
        }
      } catch (err) {
        if (process.env.EXPO_OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
        }
        if (err instanceof ApiClientError) {
          setErrorMsg(err.message);
        } else {
          setErrorMsg('Verification failed. Please check your code and try again.');
        }
      } finally {
        setVerifying(false);
      }
    },
    [channel, completeAuth, targetValue, verifying]
  );

  const handleOtpChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtp(digitsOnly);
    if (errorMsg) setErrorMsg(null);
    if (digitsOnly.length < OTP_LENGTH) {
      lastSubmittedOtpRef.current = null;
      return;
    }
    if (lastSubmittedOtpRef.current !== digitsOnly) {
      lastSubmittedOtpRef.current = digitsOnly;
      handleVerify(digitsOnly);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending || !targetValue) return;
    setResending(true);
    setErrorMsg(null);
    lastSubmittedOtpRef.current = null;
    setOtp('');

    try {
      const res =
        channel === 'phone'
          ? await authApi.sendPhoneOtp(targetValue)
          : await authApi.sendEmailOtp(targetValue);
      setCooldown(res.resendAfterSeconds ?? 60);
      if (process.env.EXPO_OS !== 'web') {
        Haptics.selectionAsync().catch(() => {});
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 429 && err.retryAfterSeconds) {
          setCooldown(err.retryAfterSeconds);
        }
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Could not resend the code right now.');
      }
    } finally {
      setResending(false);
    }
  };

  const boxes = Array.from({ length: OTP_LENGTH }, (_, idx) => otp[idx] ?? '');

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + Spacing.xxl,
            paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xxxl,
          },
        ]}>
        <View style={styles.container}>
          <View style={styles.headerBlock}>
            <ThemedText variant="title">Enter verification code</ThemedText>
            <ThemedText variant="body" themeColor="textSecondary">
              We sent a 6-digit code to{' '}
              <ThemedText variant="bodyMedium">{maskedTarget}</ThemedText>
            </ThemedText>
          </View>

          <Pressable
            accessibilityLabel="6-digit verification code"
            onPress={() => inputRef.current?.focus()}
            style={styles.otpContainer}>
            <View style={styles.boxesRow} pointerEvents="none">
              {boxes.map((digit, index) => {
                const isActive = otp.length === index || (otp.length === OTP_LENGTH && index === 5);
                return (
                  <View
                    key={index}
                    style={[
                      styles.digitBox,
                      {
                        backgroundColor: theme.surface,
                        borderColor: errorMsg
                          ? theme.danger
                          : isActive
                            ? theme.primary
                            : digit
                              ? theme.borderStrong
                              : theme.border,
                        borderWidth: isActive || errorMsg ? 1.5 : 1,
                      },
                    ]}>
                    <ThemedText variant="title" style={styles.digitText}>
                      {digit}
                    </ThemedText>
                  </View>
                );
              })}
            </View>

            <TextInput
              ref={inputRef}
              value={otp}
              onChangeText={handleOtpChange}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={OTP_LENGTH}
              autoFocus
              caretHidden
              style={styles.hiddenInput}
              accessibilityLabel="Verification code input"
            />
          </Pressable>

          {errorMsg ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: theme.dangerTint, borderColor: theme.danger },
              ]}>
              <AppIcon name="error" size={18} color={theme.danger} />
              <ThemedText selectable variant="subhead" style={{ color: theme.danger, flex: 1 }}>
                {errorMsg}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button
              title="Verify & Continue"
              size="lg"
              loading={verifying}
              disabled={otp.length !== OTP_LENGTH}
              onPress={() => handleVerify(otp)}
            />

            <View style={styles.resendRow}>
              <ThemedText variant="subhead" themeColor="textSecondary">
                Didn’t receive it?
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                disabled={cooldown > 0 || resending}
                hitSlop={10}
                onPress={handleResend}
                style={({ pressed }) => [
                  styles.resendBtn,
                  pressed && cooldown === 0 && { opacity: 0.65 },
                ]}>
                <ThemedText
                  variant="subheadMedium"
                  style={[
                    styles.tabular,
                    { color: cooldown > 0 ? theme.textMuted : theme.primary },
                  ]}>
                  {resending
                    ? 'Sending...'
                    : cooldown > 0
                      ? `Resend in ${cooldown}s`
                      : 'Resend code'}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.xl,
  },
  headerBlock: {
    gap: Spacing.sm,
  },
  otpContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  digitBox: {
    flex: 1,
    height: 58,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontVariant: ['tabular-nums'],
    fontSize: 24,
    lineHeight: 28,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0.02,
    fontSize: Typography.title.fontSize,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  actions: {
    gap: Spacing.base,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minHeight: 44,
  },
  resendBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
