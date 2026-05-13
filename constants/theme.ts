// HydroLembre Design System – Theme Tokens

export const COLORS_LIGHT = {
  // Brand
  primary: '#2DBEFF',
  primaryDark: '#1A9FDE',
  primaryLight: '#E8F7FF',
  accent: '#FFC857',
  danger: '#FF6B6B',
  success: '#4CAF50',

  // Background layers
  bg: '#F0F8FF',
  bgCard: '#FFFFFF',
  bgCardSecondary: '#F5FBFF',
  bgOverlay: 'rgba(45,190,255,0.07)',

  // Text
  textPrimary: '#0D2B45',
  textSecondary: '#5A7A99',
  textMuted: '#9BB5C8',
  textOnPrimary: '#FFFFFF',

  // Borders & Dividers
  border: '#D6EEFA',
  divider: '#E8F4FD',

  // Tab bar
  tabBarBg: '#FFFFFF',
  tabBarActive: '#2DBEFF',
  tabBarInactive: '#9BB5C8',

  // Status bar
  statusBar: 'dark' as const,
};

export const COLORS_DARK = {
  // Brand
  primary: '#2DBEFF',
  primaryDark: '#1A9FDE',
  primaryLight: '#122A3A',
  accent: '#FFC857',
  danger: '#FF6B6B',
  success: '#4CAF50',

  // Background layers
  bg: '#0A1A28',
  bgCard: '#122233',
  bgCardSecondary: '#0D1E2E',
  bgOverlay: 'rgba(45,190,255,0.10)',

  // Text
  textPrimary: '#EAF4FF',
  textSecondary: '#8BB5D1',
  textMuted: '#4A6E8A',
  textOnPrimary: '#FFFFFF',

  // Borders & Dividers
  border: '#1D3A52',
  divider: '#162D42',

  // Tab bar
  tabBarBg: '#0D1E2E',
  tabBarActive: '#2DBEFF',
  tabBarInactive: '#4A6E8A',

  // Status bar
  statusBar: 'light' as const,
};

export type Colors = Omit<typeof COLORS_LIGHT, 'statusBar'> & { statusBar: 'dark' | 'light' };

export function getColors(dark: boolean): Colors {
  return dark ? COLORS_DARK : COLORS_LIGHT;
}

// Drink type colors & icons
export const DRINK_CONFIG = {
  water: { label: 'Água', icon: '💧', color: '#2DBEFF', defaultAmount: 250 },
  coffee: { label: 'Café', icon: '☕', color: '#8B5E3C', defaultAmount: 200 },
  tea: { label: 'Chá', icon: '🍵', color: '#5CB85C', defaultAmount: 300 },
  juice: { label: 'Suco', icon: '🧃', color: '#FFC857', defaultAmount: 200 },
} as const;

export const AMOUNTS = [150, 200, 250, 300, 350, 500];

// Typography scale
export const FONT = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

// Spacing scale
export const SPACE = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// Border radius
export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
};
