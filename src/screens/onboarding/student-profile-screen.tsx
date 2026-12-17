import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiClientError } from '@/api/client';
import { studentsApi } from '@/api/students';
import type { CreateStudentProfilePayload } from '@/api/types';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { DateField, formatIsoDate } from '@/components/date-field';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

const CLASS_LEVELS = [10];
const BOARDS = ['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE', 'Other'];
const ACADEMIC_TOPICS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Economics',
  'Commerce',
  'Literature',
  'Design',
  'History',
];
const CAREER_TOPICS = [
  'Software Engineering',
  'Data Science',
  'Medicine',
  'Architecture',
  'Product Design',
  'Finance',
  'Law',
  'Research',
];

const DEFAULT_DOB = new Date(2010, 4, 15);
const MIN_DOB = new Date(1920, 0, 1);

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        if (process.env.EXPO_OS !== 'web') {
          Haptics.selectionAsync().catch(() => {});
        }
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.surfaceSelected : theme.surface,
          borderColor: selected ? theme.primary : theme.border,
          borderWidth: selected ? 1.5 : 1,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <ThemedText
        variant="subheadMedium"
        style={{ color: selected ? theme.primary : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function StudentProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { completeStudentOnboarding, logout } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);

  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date>(DEFAULT_DOB);
  const [classLevel, setClassLevel] = useState<number>(10);
  const [schoolName, setSchoolName] = useState('');

  const [board, setBoard] = useState<string | null>(null);
  const [schoolCity, setSchoolCity] = useState('');
  const [academicInterests, setAcademicInterests] = useState<string[]>([]);
  const [careerInterests, setCareerInterests] = useState<string[]>([]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const validateStepOne = (): boolean => {
    const errors: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const trimmedSchool = schoolName.trim();

    if (trimmedName.length < 2 || trimmedName.length > 150) {
      errors.fullName = 'Enter your full name (at least 2 characters).';
    }
    if (trimmedSchool.length < 2 || trimmedSchool.length > 200) {
      errors.schoolName = 'Enter your school name (at least 2 characters).';
    }

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dobMidnight = new Date(
      dateOfBirth.getFullYear(),
      dateOfBirth.getMonth(),
      dateOfBirth.getDate()
    );
    if (dobMidnight >= todayMidnight || dateOfBirth.getFullYear() < 1920) {
      errors.dateOfBirth = 'Choose a valid past date of birth.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextStep = () => {
    setBannerError(null);
    if (!validateStepOne()) return;
    setStep(2);
  };

  const submitProfile = async (includeOptional: boolean) => {
    if (submitting) return;
    setBannerError(null);
    if (!validateStepOne()) {
      setStep(1);
      return;
    }

    const payload: CreateStudentProfilePayload = {
      fullName: fullName.trim(),
      dateOfBirth: formatIsoDate(dateOfBirth),
      classLevel,
      schoolName: schoolName.trim(),
    };

    if (includeOptional) {
      if (board) payload.board = board;
      if (schoolCity.trim()) payload.schoolCity = schoolCity.trim();
      if (academicInterests.length > 0) payload.academicInterests = academicInterests;
      if (careerInterests.length > 0) payload.careerInterests = careerInterests;
    }

    setSubmitting(true);
    try {
      const profile = await studentsApi.createProfile(payload);
      if (process.env.EXPO_OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      completeStudentOnboarding(profile);
      router.replace('/(app)');
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'PROFILE_ALREADY_EXISTS') {
          try {
            const existing = await studentsApi.getProfile();
            completeStudentOnboarding(existing);
            router.replace('/(app)');
            return;
          } catch {
            // Fall through to banner message
          }
        }
        if (err.details?.length) {
          const mapped: Record<string, string> = {};
          for (const d of err.details) {
            const fieldName = d.field.replace(/^body\./, '');
            mapped[fieldName] = d.message;
          }
          setFieldErrors(mapped);
          if (mapped.fullName || mapped.dateOfBirth || mapped.classLevel || mapped.schoolName) {
            setStep(1);
          }
        }
        setBannerError(err.message);
      } else {
        setBannerError('Could not save your profile right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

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
            paddingTop: insets.top + Spacing.xl,
            paddingBottom: Math.max(insets.bottom, Spacing.base) + Spacing.xxl,
          },
        ]}>
        <View style={styles.container}>
          <View style={styles.topRow}>
            <ThemedText variant="title">
              {step === 1 ? 'Your details' : 'Interests'}
            </ThemedText>

            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={async () => {
                await logout();
                router.replace('/(auth)/login');
              }}
              style={({ pressed }) => [styles.signOutLink, pressed && { opacity: 0.6 }]}>
              <ThemedText variant="subhead" themeColor="textSecondary">
                Sign out
              </ThemedText>
            </Pressable>
          </View>

          {bannerError ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: theme.dangerTint, borderColor: theme.danger },
              ]}>
              <AppIcon name="error" size={18} color={theme.danger} />
              <ThemedText selectable variant="subhead" style={{ color: theme.danger, flex: 1 }}>
                {bannerError}
              </ThemedText>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.formGap}>
              <TextField
                label="Full name"
                placeholder="Aarav Sharma"
                autoCapitalize="words"
                textContentType="name"
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: '' }));
                }}
                error={fieldErrors.fullName}
              />

              <DateField
                label="Date of birth"
                value={dateOfBirth}
                minimumDate={MIN_DOB}
                maximumDate={new Date()}
                error={fieldErrors.dateOfBirth}
                onChange={(d) => {
                  setDateOfBirth(d);
                  if (fieldErrors.dateOfBirth) setFieldErrors((p) => ({ ...p, dateOfBirth: '' }));
                }}
              />

              <View style={styles.fieldGroup}>
                <ThemedText variant="subheadMedium">Class / Grade</ThemedText>
                <View style={styles.wrapChips}>
                  {CLASS_LEVELS.map((lvl) => (
                    <Chip
                      key={lvl}
                      label={`Class ${lvl}`}
                      selected={classLevel === lvl}
                      onPress={() => setClassLevel(lvl)}
                    />
                  ))}
                </View>
              </View>

              <TextField
                label="School name"
                placeholder="Delhi Public School"
                autoCapitalize="words"
                value={schoolName}
                onChangeText={(text) => {
                  setSchoolName(text);
                  if (fieldErrors.schoolName) setFieldErrors((p) => ({ ...p, schoolName: '' }));
                }}
                error={fieldErrors.schoolName}
              />

              <View style={styles.footerRowRight}>
                <Button
                  title="Next"
                  rightIcon="arrow-right"
                  onPress={handleNextStep}
                  style={styles.nextBtn}
                />
              </View>
            </View>
          ) : (
            <View style={styles.formGap}>
              <View style={styles.fieldGroup}>
                <ThemedText variant="subheadMedium">School board</ThemedText>
                <View style={styles.wrapChips}>
                  {BOARDS.map((b) => (
                    <Chip
                      key={b}
                      label={b}
                      selected={board === b}
                      onPress={() => setBoard(board === b ? null : b)}
                    />
                  ))}
                </View>
              </View>

              <TextField
                label="City (optional)"
                placeholder="New Delhi"
                autoCapitalize="words"
                value={schoolCity}
                onChangeText={setSchoolCity}
              />

              <View style={styles.fieldGroup}>
                <ThemedText variant="subheadMedium">Favorite subjects</ThemedText>
                <View style={styles.wrapChips}>
                  {ACADEMIC_TOPICS.map((topic) => (
                    <Chip
                      key={topic}
                      label={topic}
                      selected={academicInterests.includes(topic)}
                      onPress={() =>
                        toggleItem(academicInterests, topic, setAcademicInterests)
                      }
                    />
                  ))}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <ThemedText variant="subheadMedium">Careers you’re curious about</ThemedText>
                <View style={styles.wrapChips}>
                  {CAREER_TOPICS.map((career) => (
                    <Chip
                      key={career}
                      label={career}
                      selected={careerInterests.includes(career)}
                      onPress={() => toggleItem(careerInterests, career, setCareerInterests)}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.stepTwoActions}>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={10}
                  onPress={() => setStep(1)}
                  style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}>
                  <AppIcon name="arrow-left" size={16} color={theme.textSecondary} />
                  <ThemedText variant="subheadMedium" themeColor="textSecondary">
                    Back
                  </ThemedText>
                </Pressable>

                <View style={styles.rightBtns}>
                  <Button
                    title="Skip"
                    variant="ghost"
                    size="md"
                    disabled={submitting}
                    onPress={() => submitProfile(false)}
                  />
                  <Button
                    title="Finish"
                    rightIcon="check"
                    loading={submitting}
                    onPress={() => submitProfile(true)}
                    style={styles.finishBtn}
                  />
                </View>
              </View>
            </View>
          )}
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  signOutLink: {
    minHeight: 44,
    justifyContent: 'center',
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
  formGap: {
    gap: Spacing.lg,
  },
  fieldGroup: {
    gap: Spacing.sm,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    minHeight: 40,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerRowRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: Spacing.sm,
  },
  nextBtn: {
    minWidth: 128,
  },
  stepTwoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingRight: Spacing.sm,
  },
  rightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  finishBtn: {
    minWidth: 120,
  },
});
