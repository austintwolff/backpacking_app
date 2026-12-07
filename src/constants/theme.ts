import '@/global.css';

import { Platform } from 'react-native';

/**
 * Matte white cards on an off-white canvas, with dark green and green doing the work.
 * Yellow is reserved for stars and wishlist pins, echoing the sun in the logo.
 */
export const Colors = {
  /** Off-white canvas behind everything. */
  bg: '#F5F4EF',
  /** The sky behind the globe. Keep in step with NIGHT in globe-dom.tsx. */
  night: '#08160F',
  /** Warmer paper behind a trip report. */
  paper: '#FAF8F1',
  /** Ruled lines and dotted leaders on a trip report. */
  rule: '#CFCBBB',
  /** Matte white cards and inputs. */
  surface: '#FFFFFF',
  /** Greyish wells: segmented tracks, pressed states. */
  surfaceMuted: '#EBEAE3',
  border: '#E1DFD6',
  text: '#16261D',
  textSecondary: '#5C6B61',
  textTertiary: '#95A198',
  /** Dark green: primary buttons, selected chips, the active tab. */
  primary: '#1E4D38',
  onPrimary: '#FFFFFF',
  /** Green: wishlist badges and icons. */
  green: '#3F8F5B',
  greenSoft: '#E2EFE5',
  /** Yellow from the logo: star ratings and wishlist pins. */
  star: '#EDB522',
  /** Places you have been, and the tint over ground you have seen. */
  been: '#D9604A',
  danger: '#C2382E',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const Shadow = {
  /** Resting cards. */
  card: '0 1px 2px rgba(22, 38, 29, 0.05), 0 6px 20px rgba(22, 38, 29, 0.06)',
  /** Controls floating over the globe. */
  floating: '0 2px 6px rgba(22, 38, 29, 0.10), 0 12px 32px rgba(22, 38, 29, 0.16)',
} as const;

export const Fonts = {
  /** Serif display face for large titles. Loaded in the root layout. */
  display: 'InstrumentSerif_400Regular',
  displayItalic: 'InstrumentSerif_400Regular_Italic',
  /** Book serif for the body of a trip report, as on the old trip-report sites. */
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: "Georgia, 'Iowan Old Style', 'Times New Roman', serif",
  }),
  /** Typewriter face for ledgers, labels and figure numbers. */
  mono: Platform.select({
    ios: 'Courier New',
    android: 'monospace',
    default: "'Courier New', Courier, ui-monospace, monospace",
  }),
} as const;

/** Space the tab bar takes at the bottom of a tab screen, on top of the safe area. */
export const BottomTabInset = Platform.select({ ios: 50, android: 80, default: 76 });
export const MaxContentWidth = 720;
