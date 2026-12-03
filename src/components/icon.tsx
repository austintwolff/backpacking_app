import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { StyleProp, ViewStyle } from 'react-native';

import { Colors } from '@/constants/theme';

type Names = Extract<SymbolViewProps['name'], object>;
type MaterialName = NonNullable<Names['android']>;

function symbol(ios: NonNullable<Names['ios']>, material: MaterialName): Names {
  return { ios, android: material, web: material };
}

const ICONS = {
  globe: symbol('globe.americas.fill', 'public'),
  star: symbol('star.fill', 'star'),
  flag: symbol('flag.fill', 'flag'),
  plus: symbol('plus', 'add'),
  close: symbol('xmark', 'close'),
  check: symbol('checkmark', 'check'),
  chevron: symbol('chevron.right', 'chevron_right'),
  search: symbol('magnifyingglass', 'search'),
  trash: symbol('trash', 'delete'),
  rank: symbol('arrow.up.arrow.down', 'swap_vert'),
  pin: symbol('mappin', 'place'),
  clock: symbol('clock', 'schedule'),
  calendar: symbol('calendar', 'calendar_month'),
  lock: symbol('lock.fill', 'lock'),
  photo: symbol('photo.on.rectangle.angled', 'add_photo_alternate'),
  edit: symbol('pencil', 'edit'),
  back: symbol('chevron.left', 'chevron_left'),
  up: symbol('arrow.up', 'arrow_upward'),
  down: symbol('arrow.down', 'arrow_downward'),
  backpacking: symbol('tent.fill', 'camping'),
  hike: symbol('figure.hiking', 'hiking'),
  city: symbol('building.2.fill', 'location_city'),
  landmark: symbol('building.columns.fill', 'account_balance'),
  nature: symbol('mountain.2.fill', 'landscape'),
} satisfies Record<string, Names>;

export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** SF Symbols on iOS, Material Symbols on Android and web. */
export function Icon({ name, size = 20, color = Colors.text, style }: IconProps) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} style={style} />;
}
