import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAppTheme } from '@/components/app-theme';
import AppTabs from '@/components/app-tabs';
import { ROUTES } from '@/constants/routes';
import { AppColors } from '@/constants/theme';
import { getAuthToken } from '@/services/authToken';

export default function TabLayout() {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void getAuthToken()
      .then((token) => {
        if (active) setIsAuthorized(Boolean(token));
      })
      .catch(() => {
        if (active) setIsAuthorized(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAuthorized === null) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!isAuthorized) return <Redirect href={ROUTES.SIGN_IN} />;

  return <AppTabs />;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
