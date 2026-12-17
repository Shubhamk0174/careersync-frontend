import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authApi } from '@/api/auth';
import { ApiClientError } from '@/api/client';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

import { COUNTRY_OPTIONS, CountryCodeSheet } from './country-code-sheet';
import { GoogleSignInButton } from './google-signin-button';

type AuthChannel = 'phone' | 'email';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { completeAuth } = useAuth();

  const [channel, setChannel] = useState<AuthChannel>('phone');
  const [dialCode, setDialCode] = useState(COUNTRY_OPTIONS[0].dialCode);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');

  const [fieldError, setFieldError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchChannel = (next: AuthChannel) => {
    setChannel(next);
    setFieldError(null);
    setBannerError(null);
    if (process.env.EXPO_OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleSendOtp = async () => {
    if (submitting) return;
    setFieldError(null);
    setBannerError(null);

    if (channel === 'phone') {
      const cleanedDigits = phoneInput.replace(/[\s\-()]/g, '');
      const e164 = cleanedDigits.startsWith('+') ? cleanedDigits : `${dialCode}${cleanedDigits}`;

      if (!E164_REGEX.test(e164)) {
        setFieldError('Enter a valid mobile number (e.g. 9876543210).');
        return;
      }

      setSubmitting(true);
      try {
        const res = await authApi.sendPhoneOtp(e164);
        if (process.env.EXPO_OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
        router.push({
          pathname: '/(auth)/verify-otp',
          params: {
            channel: 'phone',
            value: e164,
            maskedTarget: res.target,
            resendAfter: String(res.resendAfterSeconds ?? 60),
          },
        });
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.status === 429 && err.retryAfterSeconds) {
            setBannerError(`Please wait ${err.retryAfterSeconds}s before requesting another code.`);
          } else {
            setBannerError(err.message);
          }
        } else {
          setBannerError('Unable to send OTP right now. Please try again.');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const normalizedEmail = emailInput.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 254) {
      setFieldError('Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.sendEmailOtp(normalizedEmail);
      if (process.env.EXPO_OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      router.push({
        pathname: '/(auth)/verify-otp',
        params: {
          channel: 'email',
          value: normalizedEmail,
          maskedTarget: res.target,
          resendAfter: String(res.resendAfterSeconds ?? 60),
        },
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 429 && err.retryAfterSeconds) {
          setBannerError(`Please wait ${err.retryAfterSeconds}s before requesting another code.`);
        } else {
          setBannerError(err.message);
        }
      } else {
        setBannerError('Unable to send OTP right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleIdToken = useCallback(
    async (idToken: string) => {
      setBannerError(null);
      try {
        const authData = await authApi.signInWithGoogle(idToken);
        const nextState = await completeAuth(authData);
        if (nextState === 'needs_onboarding') {
          router.replace('/(onboarding)/student-profile');
        } else {
          router.replace('/(app)');
        }
      } catch (err) {
        if (err instanceof ApiClientError) {
          setBannerError(err.message);
        } else {
          setBannerError('Google sign-in could not be completed.');
        }
      }
    },
    [completeAuth]
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      {router.canGoBack() ? (
        <View style={[styles.topBar, { paddingTop: insets.top + Spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}>
            <AppIcon name="arrow-left" size={20} color={theme.text} />
          </Pressable>
        </View>
      ) : null}

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: router.canGoBack() ? Spacing.base : insets.top + Spacing.xl,
            paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xxl,
          },
        ]}>
        <View style={styles.container}>
          <View style={styles.headerBlock}>
            <ThemedText variant="title">Sign in</ThemedText>
          </View>

          {bannerError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: theme.dangerTint, borderColor: theme.danger },
              ]}>
              <AppIcon name="error" size={18} color={theme.danger} />
              <ThemedText
                selectable
                variant="subhead"
                style={[styles.errorBannerText, { color: theme.danger }]}>
                {bannerError}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.formSection}>
            {channel === 'phone' ? (
              <TextField
                label="Mobile number"
                placeholder="98765 43210"
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel"
                returnKeyType="done"
                value={phoneInput}
                onChangeText={(text) => {
                  setPhoneInput(text);
                  if (fieldError) setFieldError(null);
                }}
                onSubmitEditing={handleSendOtp}
                error={fieldError}
                leftAdornment={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Country code ${dialCode}`}
                    hitSlop={8}
                    onPress={() => setSheetOpen(true)}
                    style={({ pressed }) => [
                      styles.countryPill,
                      {
                        backgroundColor: theme.surfaceMuted,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}>
                    <ThemedText variant="subheadMedium">{dialCode}</ThemedText>
                    <AppIcon name="chevron-down" size={14} color={theme.textSecondary} />
                  </Pressable>
                }
              />
            ) : (
              <TextField
                label="Email address"
                placeholder="student@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                autoComplete="email"
                returnKeyType="done"
                value={emailInput}
                onChangeText={(text) => {
                  setEmailInput(text);
                  if (fieldError) setFieldError(null);
                }}
                onSubmitEditing={handleSendOtp}
                error={fieldError}
              />
            )}

            <Button
              title="Send OTP"
              size="lg"
              loading={submitting}
              onPress={handleSendOtp}
            />

            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={() => switchChannel(channel === 'phone' ? 'email' : 'phone')}
              style={({ pressed }) => [styles.switchLink, pressed && { opacity: 0.65 }]}>
              <AppIcon
                name={channel === 'phone' ? 'email' : 'phone'}
                size={16}
                color={theme.primary}
              />
              <ThemedText variant="subheadMedium" style={{ color: theme.primary }}>
                {channel === 'phone' ? 'Use email instead' : 'Use mobile number instead'}
              </ThemedText>
            </Pressable>
          </View>

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
            <ThemedText variant="caption" themeColor="textMuted">
              OR
            </ThemedText>
            <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          </View>

          <GoogleSignInButton
            disabled={submitting}
            onIdToken={handleGoogleIdToken}
            onError={setBannerError}
          />
        </View>
      </KeyboardAwareScrollView>

      <CountryCodeSheet
        isPresented={sheetOpen}
        selectedDialCode={dialCode}
        onSelect={(country) => setDialCode(country.dialCode)}
        onDismiss={() => setSheetOpen(false)}
      />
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
  topBar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.xl,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.lg,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerBlock: {
    gap: Spacing.xs,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  errorBannerText: {
    flex: 1,
  },
  formSection: {
    gap: Spacing.base,
  },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
  },
  switchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    minHeight: 44,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
