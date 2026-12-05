import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AuthButton, AuthField, AuthLink, AuthScreen, useAuthToast } from '@/components/auth-ui';
import { useAppTheme } from '@/components/app-theme';
import { AppColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { registerUser } from '@/services/auth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const { toast, showToast } = useAuthToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    const nextErrors: typeof errors = {};
    if (name.trim().length < 2) nextErrors.name = 'Enter your full name.';
    if (!EMAIL_PATTERN.test(email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    try {
      await registerUser({ name: name.trim(), email: email.trim(), password });
      router.replace(ROUTES.HOME_TABS);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not create your account.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Build a wardrobe that makes getting dressed easier."
      toast={toast}>
      <AuthField
        label="Full name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setErrors((current) => ({ ...current, name: undefined }));
        }}
        placeholder="Your full name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        errorMessage={errors.name}
      />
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
        errorMessage={errors.email}
      />
      <AuthField
        label="Password"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setErrors((current) => ({ ...current, password: undefined }));
        }}
        placeholder="At least 8 characters"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        errorMessage={errors.password}
      />
      <AuthButton title="Create account" onPress={() => void submit()} isLoading={isSubmitting} />
      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Text style={{ color: colors.secondary, fontSize: 13 }}>Already have an account?</Text>
        <View style={{ marginTop: 8 }}>
          <AuthLink href={ROUTES.SIGN_IN} label="Sign in" />
        </View>
      </View>
    </AuthScreen>
  );
}
