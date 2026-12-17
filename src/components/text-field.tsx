import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string | null;
  helperText?: string;
  leftAdornment?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: TextInputProps['style'];
}

export function TextField({
  label,
  error,
  helperText,
  leftAdornment,
  containerStyle,
  inputStyle,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.danger
    : focused
      ? theme.borderFocus
      : theme.border;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <ThemedText variant="subheadMedium" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}

      <View
        style={[
          styles.inputRow,
          {
            backgroundColor: theme.surface,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
          },
        ]}>
        {leftAdornment ? <View style={styles.adornment}>{leftAdornment}</View> : null}
        <TextInput
          placeholderTextColor={theme.textMuted}
          selectionColor={theme.primary}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            Typography.body,
            { color: theme.text },
            inputStyle,
          ]}
          {...rest}
        />
      </View>

      {error ? (
        <ThemedText
          selectable
          variant="caption"
          style={[styles.feedback, { color: theme.danger }]}>
          {error}
        </ThemedText>
      ) : helperText ? (
        <ThemedText
          variant="caption"
          style={[styles.feedback, { color: theme.textSecondary }]}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  label: {
    marginBottom: 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.base,
    gap: Spacing.sm,
  },
  adornment: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingVertical: Spacing.sm,
  },
  feedback: {
    marginTop: 2,
  },
});
