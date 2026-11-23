import { AntDesign, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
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

export type HomeScreenProps = {
  onRecommendationRequest: (
    request: RecommendationRequest,
  ) => void | Promise<void>;
};

// Counts currently reflect the sample items in the Wardrobe screen.
const WARDROBE_COUNTS = [
  { label: 'Clothing', count: 2, icon: 'tshirt-crew' },
  { label: 'Footwear', count: 1, icon: 'shoe-sneaker' },
  { label: 'Perfumes', count: 1, icon: 'bottle-tonic' },
] as const satisfies readonly {
  label: string;
  count: number;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[];

export function HomeScreenContent({ onRecommendationRequest }: HomeScreenProps) {
  const router = useRouter();
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [customOccasion, setCustomOccasion] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function requestRecommendation() {
    const selectedOccasion =
      occasion === 'custom' ? customOccasion.trim() : OCCASIONS.find((item) => item.id === occasion)?.label;

    if (!selectedOccasion) {
      setError(occasion === 'custom' ? 'Enter an occasion to continue.' : 'Choose an occasion to continue.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onRecommendationRequest({
        occasion: selectedOccasion,
        details: details.trim(),
      });
    } catch(error) {
      console.log(error)
      Alert.alert('Could not get a recommendation', 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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
              <Text style={styles.title}>Good morning.</Text>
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

            {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              onPress={requestRecommendation}
              disabled={isSubmitting}
              style={({ pressed }) => [styles.recommendButton, pressed && styles.pressed, isSubmitting && styles.disabled]}>
              {isSubmitting ? (
                <ActivityIndicator color={C.surface} />
              ) : (
                <>
                  <AntDesign name="star" size={16} color={C.surface} />
                  <Text style={styles.recommendButtonText}>Get my recommendation</Text>
                </>
              )}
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
              {WARDROBE_COUNTS.map((item) => (
                <View key={item.label} style={styles.countItem}>
                  <Text style={styles.count}>{item.count}</Text>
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

import {
  getOutfitRecommendations,
  type RecommendationRequest,
} from '@/services/outfitRecommendations';

export default function HomeScreen() {
  async function handleRecommendationRequest(
    request: RecommendationRequest,
  ) {
    const recommendations = await getOutfitRecommendations(request);

    if (recommendations.length === 0) {
      Alert.alert(
        'No outfit found',
        'Try adding more clothing items to your wardrobe.',
      );
      return;
    }

    Alert.alert(
      recommendations[0].title,
      recommendations[0].reason,
    );
  }

  return (
    <HomeScreenContent
      onRecommendationRequest={handleRecommendationRequest}
    />
  );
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
  countRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 17 },
  countItem: { flex: 1, alignItems: 'center' },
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
  disabled: { opacity: 0.65 },
});
