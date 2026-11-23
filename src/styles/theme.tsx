import { Spacing } from '@/constants/theme';
import { StyleSheet } from 'react-native';

export const colors = {
  background: '#F7F5F0',
  primary: '#007AFF',
  secondary: '#5856D6',
  text: '#000000',
  white: '#FFFFFF',
};

export const globalStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    backgroundColor: colors.background,
  },
  centerAll: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});