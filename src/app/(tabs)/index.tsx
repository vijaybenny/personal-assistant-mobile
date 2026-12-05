import { AntDesign, MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROUTES } from '@/constants/routes';
import { getProfile, type ProfileUser } from '@/services/profile';
import { getWardrobeItemsMeta, type WardrobeItemsMeta } from '@/services/wardrobeItems';
import * as Location from 'expo-location';

let recommendationRequestSequence = 0;

const C = {
  background: '#F7F5F0',
  surface: '#FFFFFF',
  panel: '#E9E7DA',
  primary: '#59634B',
  primaryDark: '#343A2D',
  text: '#292B26',
  secondary: '#77776D',
  border: '#E6E2D9',
  selected: '#DDE0D2',
};

const OCCASIONS = [
  { id: 'office', label: 'Office', icon: 'calendar' },
  { id: 'casual', label: 'Casual outing', icon: 'coffee' },
  { id: 'dinner', label: 'Dinner', icon: 'fork' },
  { id: 'custom', label: 'Something else', icon: 'bulb' },
] as const satisfies readonly {
  id: string;
  label: string;
  icon: keyof typeof AntDesign.glyphMap;
}[];

type Occasion = (typeof OCCASIONS)[number]['id'];
const STYLES = ['Smart casual', 'Casual', 'Formal'] as const;

function toIsoWithLocalOffset(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
  const offsetRemainder = Math.abs(offsetMinutes) % 60;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
    + `${sign}${pad(offsetHours)}:${pad(offsetRemainder)}`;
}

const WARDROBE_CATEGORY_MAP = [
  { key: 'shirt', label: 'Shirt', icon: 'tshirt-crew' },
  { key: 'tshirt', label: 'T-shirt', icon: 'tshirt-crew' },
  { key: 'pant', label: 'Pant', icon: 'human-male' },
  { key: 'shoes', label: 'Shoes', icon: 'shoe-sneaker' },
  { key: 'sandals', label: 'Sandals', icon: 'shoe-ballet' },
  { key: 'perfume', label: 'Perfume', icon: 'bottle-tonic' },
] as const satisfies readonly {
  key: keyof WardrobeItemsMeta;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[];

export function HomeScreenContent() {
  const router = useRouter();
  const [pickerSeed] = useState(() => new Date(Date.now() + 60 * 60 * 1000));
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [customOccasion, setCustomOccasion] = useState('');
  const [details, setDetails] = useState('');
  const [style, setStyle] = useState<(typeof STYLES)[number]>('Smart casual');
  const [plannedFor, setPlannedFor] = useState<Date | null>(null);
  const [iosPickerMode, setIosPickerMode] = useState<'date' | 'time' | null>(null);
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [locationPermissionGranted, setLocationPermissionGranted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wardrobeMeta, setWardrobeMeta] = useState<WardrobeItemsMeta | null>(null);
  const [profileName, setProfileName] = useState('');

  useFocusEffect(useCallback(() => {
    let active = true;
    void Location.getForegroundPermissionsAsync()
      .then((permission) => {
        if (active) setLocationPermissionGranted(permission.granted);
      })
      .catch(() => {
        if (active) setLocationPermissionGranted(false);
      });
    void getProfile()
      .then((profile) => {
        if (active) {
          setProfileName(profile.name.trim());
          setProfile(profile);
        }
      })
      .catch(() => {
        if (active) setProfileName('');
      });
    void getWardrobeItemsMeta()
      .then((result) => {
        if (active) setWardrobeMeta(result);
      })
      .catch(() => {
        if (active) setWardrobeMeta(null);
      });
    return () => {
      active = false;
    };
  }, []));

  function requestLocationPermission() {
    Alert.alert(
      'Use your current location?',
      'Wearwise can use your location to tailor outfit suggestions to local weather when available. Your device location is used only for this recommendation and is not saved as your preferred location.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Continue',
          onPress: () => {
            void Location.requestForegroundPermissionsAsync().then((permission) => {
              setLocationPermissionGranted(permission.granted);
              if (!permission.granted) {
                setError('Location is optional. Your saved location will be used if available.');
              } else {
                setError(null);
              }
            }).catch(() => {
              setLocationPermissionGranted(false);
              setError('Could not access your location. Recommendations still work without it.');
            });
          },
        },
      ],
    );
  }

  function choosePlannedDateTime() {
    const initial = plannedFor ?? pickerSeed;
    if (Platform.OS === 'ios') {
      setIosPickerMode('date');
      return;
    }
    if (Platform.OS !== 'android') {
      setError('Date and time selection is available in the mobile app.');
      return;
    }
    DateTimePickerAndroid.open({
      value: initial,
      mode: 'date',
      minimumDate: new Date(),
      onChange: (event, selectedDate) => {
        if (event.type !== 'set' || !selectedDate) return;
        const time = plannedFor ?? pickerSeed;
        const next = new Date(selectedDate);
        next.setHours(time.getHours(), time.getMinutes(), 0, 0);
        if (next.getTime() <= Date.now()) next.setTime(Date.now() + 60 * 60 * 1000);
        DateTimePickerAndroid.open({
          value: next,
          mode: 'time',
          onChange: (timeEvent, selectedTime) => {
            if (timeEvent.type !== 'set' || !selectedTime) return;
            const combined = new Date(next);
            combined.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);
            if (combined.getTime() <= Date.now()) {
              setError('Choose a future date and time.');
              return;
            }
            setPlannedFor(combined);
            setIosPickerMode(null);
            setError(null);
          },
        });
      },
    });
  }

  function requestRecommendation() {
    const selectedOccasion =
      occasion === 'custom' ? customOccasion.trim() : OCCASIONS.find((item) => item.id === occasion)?.label;

    if (!selectedOccasion) {
      setError(occasion === 'custom' ? 'Enter an occasion to continue.' : 'Choose an occasion to continue.');
      return;
    }

    setError(null);
    const requestId = `${Date.now()}-${++recommendationRequestSequence}`;
    router.push({
      pathname: ROUTES.OUTFIT_RECOMMENDATION_CONVERSATION,
      params: {
        request: JSON.stringify({
          occasion: selectedOccasion,
          details: details.trim(),
          style,
          ...(plannedFor ? { planned_for: toIsoWithLocalOffset(plannedFor) } : {}),
          location: profile?.preferred_location_name
            && profile.preferred_latitude !== null
            && profile.preferred_longitude !== null
            ? {
                name: profile.preferred_location_name,
                latitude: profile.preferred_latitude,
                longitude: profile.preferred_longitude,
              }
            : null,
        }),
        requestId,
      },
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.greeting}>
            <View style={styles.greetingText}>
              <Text style={styles.eyebrow}>YOUR PERSONAL ASSISTANT</Text>
              <Text numberOfLines={1} style={styles.title}>
                Good morning{profileName ? <Text style={styles.profileName}>, {profileName}</Text> : null}.
              </Text>
              <Text style={styles.subtitle}>Let’s make today a little easier.</Text>
            </View>
            <View style={styles.sunIcon}>
              <AntDesign name="sun" size={20} color={C.primary} />
            </View>
          </View>

          <View style={styles.recommendationCard}>
            <Text style={styles.cardEyebrow}>YOUR AI STYLIST</Text>
            <Text style={styles.cardTitle}>What are you dressing for?</Text>
            <Text style={styles.cardSubtitle}>I’ll put together a look using what you already own.</Text>

            <Text style={styles.fieldLabel}>Preferred style</Text>
            <View style={styles.styleRow}>
              {STYLES.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: style === item }}
                  onPress={() => setStyle(item)}
                  style={[styles.styleOption, style === item && styles.styleSelected]}>
                  <Text style={[styles.styleText, style === item && styles.styleSelectedText]}>{item}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.occasionGrid}>
              {OCCASIONS.map((item) => {
                const selected = occasion === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      setOccasion(item.id);
                      setError(null);
                    }}
                    style={[styles.occasionOption, selected && styles.occasionSelected]}>
                    <AntDesign
                      name={item.icon}
                      size={16}
                      color={C.primary}
                    />
                    <Text style={styles.occasionLabel}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {occasion === 'custom' ? (
              <TextInput
                accessibilityLabel="Custom occasion"
                value={customOccasion}
                onChangeText={(value) => {
                  setCustomOccasion(value);
                  setError(null);
                }}
                placeholder="What’s the occasion?"
                placeholderTextColor={C.secondary}
                returnKeyType="done"
                style={styles.customInput}
              />
            ) : null}

            <TextInput
              accessibilityLabel="Additional recommendation details"
              value={details}
              onChangeText={setDetails}
              placeholder="Anything else to consider? (weather, style, plans…)"
              placeholderTextColor={C.secondary}
              multiline
              textAlignVertical="top"
              style={styles.detailsInput}
            />

            <Text style={styles.fieldLabel}>Plan ahead (optional)</Text>
            <View style={styles.optionalRow}>
              <Pressable onPress={choosePlannedDateTime} style={styles.optionalButton}>
                <AntDesign name="calendar" size={15} color={C.primary} />
                <Text style={styles.optionalButtonText}>
                  {plannedFor
                    ? plannedFor.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
                    : 'Choose date and time'}
                </Text>
              </Pressable>
              {plannedFor ? (
                <Pressable
                  accessibilityLabel="Clear planned date and time"
                  onPress={() => setPlannedFor(null)}
                  hitSlop={8}>
                  <AntDesign name="close-circle" size={18} color={C.secondary} />
                </Pressable>
              ) : null}
            </View>
            {Platform.OS === 'ios' && iosPickerMode ? (
              <View style={styles.iosPickerCard}>
                <DateTimePicker
                  value={plannedFor ?? pickerSeed}
                  mode={iosPickerMode}
                  display="spinner"
                  minimumDate={iosPickerMode === 'date' ? pickerSeed : undefined}
                  onChange={(_event, selected) => {
                    if (!selected) return;
                    if (iosPickerMode === 'date') {
                      const candidate = new Date(selected);
                      const existingTime = plannedFor ?? new Date(Date.now() + 60 * 60 * 1000);
                      candidate.setHours(existingTime.getHours(), existingTime.getMinutes(), 0, 0);
                      setPlannedFor(candidate);
                      setIosPickerMode('time');
                      return;
                    }
                    const combined = new Date(selected);
                    if (combined.getTime() <= Date.now()) {
                      setError('Choose a future date and time.');
                      return;
                    }
                    setPlannedFor(combined);
                    setIosPickerMode(null);
                    setError(null);
                  }}
                />
                <Pressable onPress={() => setIosPickerMode(null)} style={styles.pickerDoneButton}>
                  <Text style={styles.locationButtonText}>Done</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.locationRow}>
              <View style={styles.locationCopy}>
                <Text style={styles.fieldLabel}>Location</Text>
                <Text style={styles.locationHint}>
                  {profile?.preferred_location_name
                    ? `Saved: ${profile.preferred_location_name}`
                    : 'Use current location for local context, or continue without it.'}
                </Text>
              </View>
              <Pressable
                onPress={requestLocationPermission}
                disabled={locationPermissionGranted}
                style={[styles.locationButton, locationPermissionGranted && styles.locationEnabled]}>
                <MaterialCommunityIcons name="crosshairs-gps" size={16} color={C.primary} />
                <Text style={styles.locationButtonText}>
                  {locationPermissionGranted ? 'Enabled' : 'Use current'}
                </Text>
              </Pressable>
            </View>

            {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              onPress={requestRecommendation}
              style={({ pressed }) => [styles.recommendButton, pressed && styles.pressed]}>
              <AntDesign name="star" size={16} color={C.surface} />
              <Text style={styles.recommendButtonText}>Get my recommendation</Text>
            </Pressable>
          </View>

          <View style={styles.wardrobeCard}>
            <View style={styles.wardrobeHeading}>
              <Text style={styles.wardrobeTitle}>Your wardrobe at a glance</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push(ROUTES.WARDROBE)}
                hitSlop={8}>
                <Text style={styles.viewLink}>View all</Text>
              </Pressable>
            </View>
            <View style={styles.countRow}>
              {WARDROBE_CATEGORY_MAP.map((item) => (
                <View key={item.key} style={styles.countItem}>
                  <Text style={styles.count}>{wardrobeMeta?.[item.key] ?? '—'}</Text>
                  <View style={styles.countLabelRow}>
                    <MaterialCommunityIcons name={item.icon} size={13} color={C.primary} />
                    <Text style={styles.countLabel}>{item.label}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function HomeScreen() {
  return <HomeScreenContent />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: C.background },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 620,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 18,
  },
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  greetingText: { flex: 1 },
  eyebrow: { color: C.secondary, fontSize: 11, letterSpacing: 0.7, marginBottom: 8 },
  title: { color: C.text, fontSize: 25, fontWeight: '700', letterSpacing: -0.4 },
  profileName: { fontWeight: '400' },
  subtitle: { color: C.secondary, fontSize: 14, marginTop: 5 },
  sunIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9E9DC',
    marginLeft: 12,
  },
  recommendationCard: {
    backgroundColor: C.panel,
    borderRadius: 18,
    padding: 16,
  },
  cardEyebrow: { color: C.primary, fontSize: 11, letterSpacing: 0.55, marginBottom: 9 },
  cardTitle: { color: C.text, fontSize: 19, fontWeight: '700' },
  cardSubtitle: { color: C.secondary, fontSize: 13, lineHeight: 19, marginTop: 5, marginBottom: 14 },
  fieldLabel: { color: C.text, fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 7 },
  styleRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 7,
    marginBottom: 12,
  },
  styleOption: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  styleSelected: { borderColor: C.primary, backgroundColor: C.selected },
  styleText: { color: C.secondary, fontSize: 12 },
  styleSelectedText: { color: C.primaryDark, fontWeight: '600' },
  occasionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  occasionOption: {
    width: '48%',
    minHeight: 55,
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: '#F8F7F1',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  occasionSelected: { borderColor: C.primary, backgroundColor: C.selected },
  occasionLabel: { color: C.text, fontSize: 13, flexShrink: 1 },
  customInput: {
    minHeight: 46,
    marginTop: 10,
    paddingHorizontal: 13,
    borderRadius: 11,
    color: C.text,
    backgroundColor: C.surface,
    fontSize: 14,
  },
  detailsInput: {
    minHeight: 72,
    marginTop: 10,
    paddingHorizontal: 13,
    paddingTop: 12,
    paddingBottom: 10,
    borderRadius: 11,
    color: C.text,
    backgroundColor: C.surface,
    fontSize: 13,
  },
  optionalRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iosPickerCard: { marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: C.surface },
  pickerDoneButton: { alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 8 },
  optionalButton: {
    minHeight: 42,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: C.surface,
  },
  optionalButtonText: { color: C.text, fontSize: 13, flexShrink: 1 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  locationCopy: { flex: 1 },
  locationHint: { color: C.secondary, fontSize: 11, lineHeight: 16 },
  locationButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: C.surface,
  },
  locationButtonText: { color: C.primary, fontSize: 12, fontWeight: '600' },
  locationEnabled: { opacity: 0.65 },
  errorText: { color: '#A0443F', fontSize: 12, marginTop: 8 },
  recommendButton: {
    minHeight: 51,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  recommendButtonText: { color: C.surface, fontSize: 15, fontWeight: '600' },
  wardrobeCard: { padding: 16, borderRadius: 16, backgroundColor: '#EAE8DE' },
  wardrobeHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wardrobeTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  viewLink: { color: C.primary, fontSize: 13, fontWeight: '500' },
  countRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
    marginTop: 17,
  },
  countItem: { width: '33.333%', alignItems: 'center' },
  count: { color: C.primaryDark, fontSize: 23, fontWeight: '700' },
  countLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 4,
  },
  countLabel: { color: C.secondary, fontSize: 12 },
  pressed: { opacity: 0.82 },
});
