import { SymbolView, type SFSymbol, type SymbolWeight } from 'expo-symbols';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';

export type AppIconName =
  | 'arrow-right'
  | 'arrow-left'
  | 'student'
  | 'parent'
  | 'phone'
  | 'email'
  | 'check'
  | 'check-circle'
  | 'logout'
  | 'calendar'
  | 'chevron-right'
  | 'chevron-down'
  | 'person'
  | 'verified'
  | 'explore'
  | 'error'
  | 'close'
  | 'edit'
  | 'book'
  | 'lock'
  | 'bookmark'
  | 'bookmark-outline'
  | 'search'
  | 'filter'
  | 'map'
  | 'building'
  | 'globe'
  | 'briefcase'
  | 'award'
  | 'location'
  | 'external-link'
  | 'minus'
  | 'trash'
  | 'info';

type AndroidIconName = React.ComponentProps<typeof SymbolView>['name'] extends infer N
  ? N extends { android?: infer A }
    ? NonNullable<A>
    : never
  : never;

const ICON_MAP: Record<AppIconName, { ios: SFSymbol; android: AndroidIconName }> = {
  'arrow-right': { ios: 'arrow.right', android: 'arrow_forward' },
  'arrow-left': { ios: 'arrow.left', android: 'arrow_back' },
  student: { ios: 'graduationcap.fill', android: 'school' },
  parent: { ios: 'person.2.fill', android: 'groups' },
  phone: { ios: 'iphone', android: 'smartphone' },
  email: { ios: 'envelope.fill', android: 'mail' },
  check: { ios: 'checkmark', android: 'check' },
  'check-circle': { ios: 'checkmark.circle.fill', android: 'check_circle' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout' },
  calendar: { ios: 'calendar', android: 'calendar_today' },
  'chevron-right': { ios: 'chevron.right', android: 'chevron_right' },
  'chevron-down': { ios: 'chevron.down', android: 'keyboard_arrow_down' },
  person: { ios: 'person.fill', android: 'person' },
  verified: { ios: 'checkmark.seal.fill', android: 'verified' },
  explore: { ios: 'safari.fill', android: 'explore' },
  error: { ios: 'exclamationmark.circle.fill', android: 'error' },
  close: { ios: 'xmark', android: 'close' },
  edit: { ios: 'pencil', android: 'edit' },
  book: { ios: 'book.fill', android: 'auto_stories' },
  lock: { ios: 'lock.fill', android: 'lock' },
  bookmark: { ios: 'bookmark.fill', android: 'bookmark' },
  'bookmark-outline': { ios: 'bookmark', android: 'bookmark_border' },
  search: { ios: 'magnifyingglass', android: 'search' },
  filter: { ios: 'line.3.horizontal.decrease.circle', android: 'filter_list' },
  map: { ios: 'map.fill', android: 'map' },
  building: { ios: 'building.2.fill', android: 'apartment' },
  globe: { ios: 'globe', android: 'language' },
  briefcase: { ios: 'briefcase.fill', android: 'work' },
  award: { ios: 'rosette', android: 'workspace_premium' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on' },
  'external-link': { ios: 'arrow.up.right.square', android: 'open_in_new' },
  minus: { ios: 'minus', android: 'remove' },
  trash: { ios: 'trash', android: 'delete' },
  info: { ios: 'info.circle.fill', android: 'info' },
};

export function AppIcon({
  name,
  size = 20,
  color,
  weight = 'medium',
  style,
}: {
  name: AppIconName;
  size?: number;
  color: ColorValue;
  weight?: SymbolWeight;
  style?: StyleProp<ViewStyle>;
}) {
  const mapped = ICON_MAP[name];
  return (
    <SymbolView
      name={{ ios: mapped.ios, android: mapped.android, web: mapped.android }}
      size={size}
      weight={weight}
      tintColor={color}
      resizeMode="scaleAspectFit"
      style={[{ width: size, height: size }, style]}
    />
  );
}
