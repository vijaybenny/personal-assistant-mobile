/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export const AppColors = {
  light: {
    background: '#F7F5F0',
    surface: '#FFFFFF',
    panel: '#E9E7DA',
    primary: '#59634B',
    primaryDark: '#343A2D',
    text: '#292B26',
    secondary: '#77776D',
    border: '#E6E2D9',
    selected: '#DDE0D2',
    chip: '#F8F7F1',
    wardrobe: '#EAE8DE',
    iconSurface: '#E9E9DC',
    accent: '#788269',
    accentSoft: '#E8EADF',
    onPrimary: '#FFFFFF',
    error: '#A0443F',
  },
  dark: {
    background: '#151713',
    surface: '#252821',
    panel: '#292D24',
    primary: '#C3D0AE',
    primaryDark: '#D5DFC8',
    text: '#F1F2EC',
    secondary: '#B1B4A8',
    border: '#3D4238',
    selected: '#414A38',
    chip: '#34382F',
    wardrobe: '#292D24',
    iconSurface: '#353B2E',
    accent: '#C3D0AE',
    accentSoft: '#353B2E',
    onPrimary: '#20251B',
    error: '#F09A91',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
