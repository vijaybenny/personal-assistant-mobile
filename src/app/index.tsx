import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { useAppTheme } from '@/components/app-theme';
import { ROUTES } from '@/constants/routes';
import { AppColors } from '@/constants/theme';
import { getAuthToken } from '@/services/authToken';

export default function IndexRoute() {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];

  useEffect(() => {
    let active = true;
    void getAuthToken()
      .then((token) => {
        if (active) router.replace(token ? ROUTES.HOME_TABS : ROUTES.SIGN_IN);
      })
      .catch(() => {
        if (active) router.replace(ROUTES.SIGN_IN);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
