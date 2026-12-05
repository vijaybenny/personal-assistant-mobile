import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AuthButton, AuthField, AuthLink, AuthScreen, useAuthToast } from '@/components/auth-ui';
import { useAppTheme } from '@/components/app-theme';
import { AppColors } from '@/constants/theme';
import { ROUTES } from '@/constants/routes';
import { requestPasswordReset, resetPassword } from '@/services/auth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ResetPasswordScreen() {
  const { reset_password_token: tokenParam } = useLocalSearchParams<{
    reset_password_token?: string | string[];
  }>();
  const token = Array.isArray(tokenParam) ? tokenParam[0] : tokenParam;
  const isCompletingReset = Boolean(token?.trim());
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const { toast, showToast } = useAuthToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    passwordConfirmation?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    const nextErrors: typeof errors = {};
    if (!isCompletingReset && !EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (isCompletingReset && password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.';
    }
    if (isCompletingReset && password !== passwordConfirmation) {
      nextErrors.passwordConfirmation = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    try {
      if (isCompletingReset && token) {
        await resetPassword({
          reset_password_token: token,
          password,
          password_confirmation: passwordConfirmation,
        });
        showToast('Your password has been updated.', 'success');
        setPassword('');
        setPasswordConfirmation('');
      } else {
        await requestPasswordReset(email.trim());
        showToast('If an account exists for that email, a reset link is on its way.', 'success');
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not reset your password.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthScreen
      title={isCompletingReset ? 'Choose a new password' : 'Reset your password'}
      subtitle={isCompletingReset
        ? 'Create a new password for your account.'
        : 'We’ll email you a secure link to reset your password.'}
      toast={toast}>
      {isCompletingReset ? (
        <>
          <AuthField
            label="New password"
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
          <AuthField
            label="Confirm new password"
            value={passwordConfirmation}
            onChangeText={(value) => {
              setPasswordConfirmation(value);
              setErrors((current) => ({ ...current, passwordConfirmation: undefined }));
            }}
            placeholder="Enter your new password again"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            errorMessage={errors.passwordConfirmation}
          />
        </>
      ) : (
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
      )}
      <AuthButton
        title={isCompletingReset ? 'Update password' : 'Send reset link'}
        onPress={() => void submit()}
        isLoading={isSubmitting}
      />
      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Text style={{ color: colors.secondary, fontSize: 13 }}>Remembered your password?</Text>
        <View style={{ marginTop: 8 }}>
          <AuthLink href={ROUTES.SIGN_IN} label="Back to sign in" />
        </View>
      </View>
    </AuthScreen>
  );
}
