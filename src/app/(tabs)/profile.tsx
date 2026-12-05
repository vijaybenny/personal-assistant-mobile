import { AntDesign } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/components/app-theme';
import { AppToast, useAuthToast } from '@/components/auth-ui';
import { ROUTES } from '@/constants/routes';
import { AppColors } from '@/constants/theme';
import { clearAuthToken } from '@/services/authToken';
import { getProfile, logoutUser, updatePreferredLocation, updateProfileName, type ProfileUser } from '@/services/profile';
import { locationGeocodingNeedsPermission, searchLocationByName, type PreferredLocation } from '@/services/location';
import * as Location from 'expo-location';

export default function ProfileScreen() {
  const { colorScheme } = useAppTheme();
  const colors = AppColors[colorScheme];
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { toast, showToast } = useAuthToast();
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [locationCandidate, setLocationCandidate] = useState<PreferredLocation | null>(null);
  const [locationError, setLocationError] = useState('');
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const loadSequence = useRef(0);

  const loadProfile = useCallback(async () => {
    const requestId = ++loadSequence.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const result = await getProfile();
      if (loadSequence.current !== requestId) return;
      setProfile(result);
      setName(result.name);
    } catch (error) {
      if (loadSequence.current !== requestId) return;
      const message = error instanceof Error ? error.message : 'Could not load your profile.';
      setLoadError(message);
      showToast(message);
    } finally {
      if (loadSequence.current === requestId) setIsLoading(false);
    }
  }, [showToast]);

  useFocusEffect(useCallback(() => {
    void loadProfile();
    return () => {
      loadSequence.current += 1;
    };
  }, [loadProfile]));

  async function saveName() {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setNameError('Enter a name with at least 2 characters.');
      return;
    }
    if (!profile || trimmedName === profile.name) return;

    setNameError('');
    setIsSaving(true);
    try {
      const updatedProfile = await updateProfileName(trimmedName);
      setProfile(updatedProfile);
      setName(updatedProfile.name);
      showToast('Your name has been updated.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update your name.');
    } finally {
      setIsSaving(false);
    }
  }

  async function searchPreferredLocation() {
    const search = async () => {
      setIsSearchingLocation(true);
      setLocationError('');
      setLocationCandidate(null);
      try {
        if (locationGeocodingNeedsPermission()) {
          const permission = await Location.requestForegroundPermissionsAsync();
          if (!permission.granted) {
            setLocationError('Location permission is needed to look up a place on this device. You can still use recommendations without a location.');
            return;
          }
        }
        setLocationCandidate(await searchLocationByName(locationQuery));
      } catch (error) {
        setLocationError(error instanceof Error ? error.message : 'Could not find that place.');
      } finally {
        setIsSearchingLocation(false);
      }
    };

    if (locationGeocodingNeedsPermission()) {
      Alert.alert(
        'Allow place lookup?',
        'Android needs foreground location permission to look up a city name. This search uses the place you enter; your device coordinates are not saved as your preferred location.',
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Continue', onPress: () => void search() }],
      );
    } else {
      void search();
    }
  }

  async function savePreferredLocation(location: PreferredLocation | null) {
    setIsSavingLocation(true);
    setLocationError('');
    try {
      const updatedProfile = await updatePreferredLocation(location);
      setProfile(updatedProfile);
      setLocationQuery('');
      setLocationCandidate(null);
      showToast(location ? 'Your preferred location has been saved.' : 'Your preferred location has been cleared.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update your preferred location.';
      setLocationError(message);
      showToast(message);
    } finally {
      setIsSavingLocation(false);
    }
  }

  async function signOut() {
    setIsLoggingOut(true);
    try {
      await logoutUser();
      await clearAuthToken();
      router.replace(ROUTES.SIGN_IN);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not log out. Please try again.');
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>YOUR ACCOUNT</Text>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>Manage your account details.</Text>
        </View>

        {isLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.mutedText}>Loading your profile…</Text>
          </View>
        ) : loadError ? (
          <View style={styles.stateCard}>
            <AntDesign name="warning" size={26} color={colors.error} />
            <Text style={styles.stateTitle}>Couldn’t load your profile</Text>
            <Text style={styles.mutedText}>{loadError}</Text>
            <Pressable onPress={() => void loadProfile()} style={styles.retryButton}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : profile ? (
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <AntDesign name="user" size={28} color={colors.primary} />
            </View>
            <Text style={styles.profileHeading}>Personal information</Text>

            <Text style={styles.label}>Name</Text>
            <TextInput
              accessibilityLabel="Your name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                setNameError('');
              }}
              placeholder="Your name"
              placeholderTextColor={colors.secondary}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="done"
              editable={!isSaving}
              style={[styles.input, nameError ? styles.inputError : null]}
            />
            {nameError ? <Text style={styles.inputErrorText}>{nameError}</Text> : null}

            <Text style={[styles.label, styles.emailLabel]}>Email</Text>
            <View style={styles.emailBox}>
              <Text style={styles.emailText}>{profile.email}</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => void saveName()}
              disabled={isSaving || name.trim() === profile.name}
              style={({ pressed }) => [
                styles.saveButton,
                (isSaving || name.trim() === profile.name) && styles.buttonDisabled,
                pressed && styles.buttonPressed,
              ]}>
              {isSaving ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <Text style={styles.saveButtonText}>Save changes</Text>
              )}
            </Pressable>

            <View style={styles.locationSection}>
              <Text style={styles.profileHeading}>Preferred location</Text>
              <Text style={styles.mutedText}>
                Used for recommendations when current device location is unavailable.
              </Text>
              <View style={styles.savedLocation}>
                <AntDesign name="environment" size={17} color={colors.primary} />
                <Text style={styles.savedLocationText}>
                  {profile.preferred_location_name ?? 'No preferred location saved'}
                </Text>
              </View>
              <TextInput
                accessibilityLabel="Search for a preferred city or place"
                value={locationQuery}
                onChangeText={(value) => {
                  setLocationQuery(value);
                  setLocationError('');
                  setLocationCandidate(null);
                }}
                placeholder="Search city or place"
                placeholderTextColor={colors.secondary}
                autoCapitalize="words"
                returnKeyType="search"
                onSubmitEditing={() => void searchPreferredLocation()}
                editable={!isSearchingLocation && !isSavingLocation}
                style={styles.locationInput}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => void searchPreferredLocation()}
                disabled={isSearchingLocation || isSavingLocation || !locationQuery.trim()}
                style={({ pressed }) => [styles.locationSearchButton, pressed && styles.buttonPressed]}>
                {isSearchingLocation ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <Text style={styles.saveButtonText}>Find location</Text>
                )}
              </Pressable>
              {locationError ? <Text accessibilityRole="alert" style={styles.inputErrorText}>{locationError}</Text> : null}
              {locationCandidate ? (
                <View style={styles.locationCandidate}>
                  <View style={styles.locationCandidateCopy}>
                    <Text style={styles.locationCandidateName}>{locationCandidate.name}</Text>
                    <Text style={styles.mutedText}>Location found. Save as your preference?</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void savePreferredLocation(locationCandidate)}
                    disabled={isSavingLocation}
                    style={styles.locationSaveButton}>
                    <Text style={styles.locationSaveText}>{isSavingLocation ? 'Saving…' : 'Save'}</Text>
                  </Pressable>
                </View>
              ) : null}
              {profile.preferred_location_name ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void savePreferredLocation(null)}
                  disabled={isSavingLocation}
                  style={styles.clearLocationButton}>
                  <Text style={styles.clearLocationText}>Clear preferred location</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          disabled={isLoggingOut}
          style={({ pressed }) => [styles.logoutButton, pressed && styles.buttonPressed]}>
          {isLoggingOut ? (
            <ActivityIndicator color={colors.error} />
          ) : (
            <>
              <AntDesign name="logout" size={17} color={colors.error} />
              <Text style={styles.logoutButtonText}>Log out</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
      <AppToast toast={toast} />
    </SafeAreaView>
  );
}

function createStyles(C: (typeof AppColors)[keyof typeof AppColors]) {
  return StyleSheet.create({
    safeArea: { flex: 1 },
    content: {
      flexGrow: 1,
      alignSelf: 'center',
      width: '100%',
      maxWidth: 620,
      paddingHorizontal: 20,
      paddingTop: 24,
      paddingBottom: 36,
      gap: 18,
    },
    heading: { marginBottom: 2 },
    eyebrow: { color: C.secondary, fontSize: 11, letterSpacing: 0.7, marginBottom: 7 },
    title: { color: C.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.6 },
    subtitle: { color: C.secondary, fontSize: 14, marginTop: 5 },
    profileCard: {
      padding: 20,
      borderRadius: 18,
      backgroundColor: C.panel,
      borderWidth: 1,
      borderColor: C.border,
    },
    avatar: {
      width: 58,
      height: 58,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 16,
      borderRadius: 29,
      backgroundColor: C.accentSoft,
    },
    profileHeading: { color: C.text, fontSize: 17, fontWeight: '700', marginBottom: 22 },
    label: { color: C.text, fontSize: 13, fontWeight: '600', marginBottom: 8 },
    input: {
      minHeight: 49,
      paddingHorizontal: 13,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 11,
      backgroundColor: C.surface,
      color: C.text,
      fontSize: 15,
    },
    inputError: { borderColor: C.error },
    inputErrorText: { color: C.error, fontSize: 12, marginTop: 6 },
    emailLabel: { marginTop: 19 },
    emailBox: {
      minHeight: 49,
      justifyContent: 'center',
      paddingHorizontal: 13,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 11,
      backgroundColor: C.chip,
    },
    emailText: { color: C.secondary, fontSize: 14 },
    locationSection: { marginTop: 27 },
    savedLocation: {
      minHeight: 45,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingHorizontal: 12,
      marginTop: 13,
      marginBottom: 11,
      borderRadius: 11,
      backgroundColor: C.chip,
    },
    savedLocationText: { color: C.text, fontSize: 14, flex: 1 },
    locationInput: {
      minHeight: 47,
      paddingHorizontal: 13,
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 11,
      backgroundColor: C.surface,
      color: C.text,
      fontSize: 14,
    },
    locationSearchButton: {
      minHeight: 45,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 9,
      borderRadius: 11,
      backgroundColor: C.primary,
    },
    locationCandidate: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      marginTop: 11,
      borderRadius: 11,
      backgroundColor: C.surface,
    },
    locationCandidateCopy: { flex: 1, gap: 4 },
    locationCandidateName: { color: C.text, fontSize: 14, fontWeight: '600' },
    locationSaveButton: {
      paddingVertical: 8,
      paddingHorizontal: 15,
      borderRadius: 9,
      backgroundColor: C.accentSoft,
    },
    locationSaveText: { color: C.primary, fontSize: 13, fontWeight: '700' },
    clearLocationButton: { alignSelf: 'flex-start', paddingVertical: 12, paddingRight: 8 },
    clearLocationText: { color: C.error, fontSize: 13, fontWeight: '600' },
    saveButton: {
      minHeight: 50,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 22,
      borderRadius: 12,
      backgroundColor: C.primary,
    },
    saveButtonText: { color: C.onPrimary, fontSize: 14, fontWeight: '700' },
    buttonDisabled: { opacity: 0.55 },
    buttonPressed: { opacity: 0.82 },
    logoutButton: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.surface,
    },
    logoutButtonText: { color: C.error, fontSize: 14, fontWeight: '700' },
    stateCard: {
      minHeight: 180,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 12,
      borderRadius: 18,
      backgroundColor: C.panel,
      borderWidth: 1,
      borderColor: C.border,
    },
    stateTitle: { color: C.text, fontSize: 17, fontWeight: '700', textAlign: 'center' },
    mutedText: { color: C.secondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
    retryButton: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.accentSoft },
    retryText: { color: C.primary, fontSize: 13, fontWeight: '700' },
  });
}
