/**
 * @fileoverview Design system tokens for SpendWise.
 * Dark luxury aesthetic — deep navy base, gold accents, glass surfaces.
 */

export const COLORS = {
  // Base palette
  bg:            '#0A0A15',   // deepest background
  bgCard:        '#12121F',   // card surface
  bgElevated:    '#1A1A2E',   // elevated surfaces / modals
  bgGlass:       'rgba(255,255,255,0.06)',
  border:        'rgba(255,255,255,0.09)',

  // Brand
  primary:       '#C9A84C',   // warm gold
  primaryLight:  '#E8C96A',
  primaryDark:   '#9A7A30',
  primaryGlow:   'rgba(201,168,76,0.18)',

  // Accent
  accent:        '#7C6FCD',   // soft violet
  accentLight:   '#A99EE8',
  accentGlow:    'rgba(124,111,205,0.18)',

  // Semantic
  success:       '#4ECB71',
  warning:       '#F5A623',
  danger:        '#FF5A5A',
  info:          '#4AAFDE',

  // Text
  textPrimary:   '#F0EDE6',
  textSecondary: '#9895A5',
  textMuted:     '#5C5A6E',
  textInverse:   '#0A0A15',

  // Chart palette (10 distinct)
  chart: [
    '#C9A84C', '#7C6FCD', '#4ECB71', '#FF5A5A', '#4AAFDE',
    '#F5A623', '#E8C96A', '#A99EE8', '#FF8B94', '#55EFC4',
  ],
};

export const FONTS = {
  // Using system fonts for Expo compatibility
  // Replace with custom fonts via expo-font if desired
  displayLarge:  { fontSize: 32, fontWeight: '700', letterSpacing: -0.5 },
  displayMedium: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  displaySmall:  { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
  titleLarge:    { fontSize: 18, fontWeight: '600', letterSpacing: 0 },
  titleMedium:   { fontSize: 16, fontWeight: '600', letterSpacing: 0.1 },
  bodyLarge:     { fontSize: 15, fontWeight: '400', letterSpacing: 0.1 },
  bodyMedium:    { fontSize: 13, fontWeight: '400', letterSpacing: 0.2 },
  labelLarge:    { fontSize: 12, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },
  labelSmall:    { fontSize: 10, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },
  mono:          { fontSize: 13, fontFamily: 'monospace' },
};

export const SPACING = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
};

export const RADIUS = {
  sm:   8,
  md:   14,
  lg:   20,
  xl:   28,
  pill: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  gold: {
    shadowColor: '#C9A84C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
};

/** Month names for display */
export const MONTH_NAMES = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
];

export const MONTH_NAMES_FULL = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
