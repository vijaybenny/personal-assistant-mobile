import { Link, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/components/app-theme';
import { AppColors } from '@/constants/theme';

export type ToastNotice = {
  message: string;
  tone: 'error' | 'success';
};

export function useAuthToast() {
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const showToast = useCallback((message: string, tone: ToastNotice['tone'] = 'error') => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  return { toast, showToast };
}

export function AuthScreen({
  title,
  subtitle,
  children,
  toast,
}: PropsWithChildren<{ title: string; subtitle: string; toast: ToastNotice | null }>) {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const styles = createStyles(colors);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Image
            accessibilityLabel="Minimalist hanger and sparkle"
            source={require('../../assets/images/hanger-sparkle.png')}
            resizeMode="contain"
            style={styles.logo}
          />
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {children}
        </View>
      </ScrollView>
      <AppToast toast={toast} />
    </SafeAreaView>
  );
}

export function AppToast({ toast }: { toast: ToastNotice | null }) {
  const { colorScheme } = useAppTheme();
  const styles = createStyles(AppColors[colorScheme]);
  if (!toast) return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[styles.toast, toast.tone === 'error' ? styles.toastError : styles.toastSuccess]}>
      <Text style={styles.toastText}>{toast.message}</Text>
    </View>
  );
}

type AuthFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  errorMessage?: string;
};

export function AuthField({ label, errorMessage, ...inputProps }: AuthFieldProps) {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const styles = createStyles(colors);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={colors.secondary}
        style={[styles.input, errorMessage ? styles.inputError : null]}
      />
      {errorMessage ? <Text style={styles.fieldError}>{errorMessage}</Text> : null}
    </View>
  );
}

export function AuthButton({
  title,
  onPress,
  isLoading = false,
}: {
  title: string;
  onPress: () => void;
  isLoading?: boolean;
}) {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const styles = createStyles(colors);

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isLoading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
      {isLoading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Text style={styles.buttonText}>{title}</Text>
      )}
    </Pressable>
  );
}

export function AuthLink({ href, label }: { href: Href; label: string }) {
  const { colorScheme } = useAppTheme();
  const styles = createStyles(AppColors[colorScheme]);

  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" hitSlop={8}>
        <Text style={styles.link}>{label}</Text>
      </Pressable>
    </Link>
  );
}

function createStyles(C: (typeof AppColors)[keyof typeof AppColors]) {
  return StyleSheet.create({
    safeArea: { flex: 1 },
    scrollContent: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
      paddingTop: 30,
      paddingBottom: 40,
    },
    card: {
      width: '100%',
      maxWidth: 440,
      padding: 24,
      borderRadius: 24,
      backgroundColor: C.panel,
    },
    logo: {
      width: 104,
      height: 104,
      borderRadius: 24,
      alignSelf: 'center',
      marginTop: 4,
      marginBottom: 24,
      backgroundColor: C.surface,
    },
    title: {
      color: C.text,
      fontSize: 28,
      fontWeight: '700',
      letterSpacing: -0.5,
      textAlign: 'center',
    },
    subtitle: {
      color: C.secondary,
      fontSize: 14,
      lineHeight: 20,
      marginTop: 8,
      marginBottom: 24,
      textAlign: 'center',
    },
    field: { marginBottom: 16 },
    label: { color: C.text, fontSize: 13, fontWeight: '600', marginBottom: 8 },
    input: {
      minHeight: 50,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 12,
      backgroundColor: C.surface,
      color: C.text,
      fontSize: 15,
    },
    inputError: { borderColor: C.error },
    fieldError: { color: C.error, fontSize: 12, marginTop: 6 },
    button: {
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
      borderRadius: 14,
      backgroundColor: C.primary,
    },
    buttonPressed: { opacity: 0.85 },
    buttonText: { color: C.onPrimary, fontSize: 15, fontWeight: '700' },
    link: { color: C.primary, fontSize: 13, fontWeight: '600', textAlign: 'center' },
    toast: {
      position: 'absolute',
      left: 20,
      right: 20,
      bottom: 24,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: 14,
      elevation: 5,
    },
    toastError: { backgroundColor: C.error },
    toastSuccess: { backgroundColor: C.primary },
    toastText: { color: C.onPrimary, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  });
}
