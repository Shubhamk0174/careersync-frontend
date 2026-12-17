import { Text, type TextProps } from 'react-native';

import { type ThemeColor, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant = keyof typeof Typography;

export type ThemedTextProps = TextProps & {
  variant?: TextVariant;
  /** Back-compat alias for template callers */
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

const legacyTypeMap: Record<NonNullable<ThemedTextProps['type']>, TextVariant> = {
  default: 'body',
  title: 'hero',
  small: 'subhead',
  smallBold: 'subheadMedium',
  subtitle: 'title',
  link: 'subheadMedium',
  linkPrimary: 'subheadMedium',
  code: 'caption',
};

export function ThemedText({
  style,
  variant,
  type,
  themeColor,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const resolvedVariant: TextVariant = variant ?? (type ? legacyTypeMap[type] : 'body');
  const resolvedColor =
    themeColor ? theme[themeColor] : type === 'linkPrimary' ? theme.primary : theme.text;

  return <Text style={[Typography[resolvedVariant], { color: resolvedColor }, style]} {...rest} />;
}
