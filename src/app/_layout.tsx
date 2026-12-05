import { useEffect } from 'react';
import { Stack, usePathname, useRouter } from 'expo-router';
import { AppThemeProvider } from '@/components/app-theme';
import { ROUTES } from '@/constants/routes';
import { subscribeToAuthSessionExpired } from '@/services/authSessionEvents';

function AuthSessionListener() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => subscribeToAuthSessionExpired(() => {
    if (pathname !== ROUTES.SIGN_IN) router.replace(ROUTES.SIGN_IN);
  }), [pathname, router]);

  return null;
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <AuthSessionListener />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="sign-in"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="register"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="reset-password"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="wardrobe/add-item"
          options={{ title: '', headerShown: true }}
        />
        <Stack.Screen
          name="outfit-recommendation-conversation"
          options={{ title: 'Your Stylist', headerShown: true }}
        />
      </Stack>
    </AppThemeProvider>
  );
}
