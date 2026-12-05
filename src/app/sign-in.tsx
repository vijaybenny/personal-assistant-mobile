import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AuthButton, AuthField, AuthLink, AuthScreen, useAuthToast } from '@/components/auth-ui';
import { useAppTheme } from '@/components/app-theme';
import { AppColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { signInUser } from '@/services/auth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignInScreen() {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const { toast, showToast } = useAuthToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    const nextErrors: typeof errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    try {
      await signInUser(email.trim(), password);
      router.replace(ROUTES.HOME_TABS);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not sign in.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Sign in to get personal outfit recommendations."
      toast={toast}>
      <AuthField
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setErrors((current) => ({ ...current, email: undefined }));
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        errorMessage={errors.email}
      />
      <AuthField
        label="Password"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setErrors((current) => ({ ...current, password: undefined }));
        }}
        placeholder="Your password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        errorMessage={errors.password}
      />
      <View style={{ alignItems: 'flex-end', marginTop: -4, marginBottom: 6 }}>
        <AuthLink href={ROUTES.RESET_PASSWORD} label="Forgot password?" />
      </View>
      <AuthButton title="Sign in" onPress={() => void submit()} isLoading={isSubmitting} />
      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Text style={{ color: colors.secondary, fontSize: 13 }}>New to the app?</Text>
        <View style={{ marginTop: 8 }}>
          <AuthLink href={ROUTES.REGISTER} label="Create an account" />
        </View>
      </View>
    </AuthScreen>
  );
}
