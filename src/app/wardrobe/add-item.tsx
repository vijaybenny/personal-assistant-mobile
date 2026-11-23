import { AntDesign } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { globalStyles } from '@/styles/theme';

export const ITEM_TYPES = [
  'Shirt',
  'T-shirt',
  'Pant',
  'Shoes',
  'Sandals',
  'Perfume',
] as const;

export type ItemType = (typeof ITEM_TYPES)[number];

export type AddItemSubmission = {
  category: ItemType;
  imageUri: string | null;
};

type AddItemFormProps = {
  onSubmit: (item: AddItemSubmission) => void | Promise<void>;
};

const C = {
  background: '#F7F5F0',
  surface: '#FFFFFF',
  primary: '#343A2D',
  accent: '#788269',
  accentSoft: '#E8EADF',
  text: '#292B26',
  secondary: '#77776D',
  border: '#E6E2D9',
  error: '#A0443F',
};

export function AddItemForm({ onSubmit }: AddItemFormProps) {
  const [category, setCategory] = useState<ItemType | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPickingImage, setIsPickingImage] = useState(false);

  async function chooseImage() {
    try {
      setIsPickingImage(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });

      if (!result.canceled) {
        setImageUri(result.assets[0]?.uri ?? null);
      }
    } catch {
      Alert.alert('Unable to open photos', 'Please try selecting an image again.');
    } finally {
      setIsPickingImage(false);
    }
  }

  async function submit() {
    if (!category) {
      setError('Choose an item category to continue.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({ category, imageUri });
    } catch {
      Alert.alert('Could not submit item', 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={globalStyles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Add item</Text>
        <Text style={styles.subtitle}>Add a piece to your wardrobe.</Text>

        <Text style={styles.label}>Category</Text>
        <View style={styles.options} accessibilityRole="radiogroup">
          {ITEM_TYPES.map((itemType) => {
            const selected = category === itemType;
            return (
              <Pressable
                key={itemType}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  setCategory(itemType);
                  setError(null);
                }}
                style={[styles.option, selected && styles.optionSelected]}>
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {itemType}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Text style={[styles.label, styles.imageLabel]}>Photo <Text style={styles.optional}>(optional)</Text></Text>
        <Pressable
          accessibilityRole="button"
          onPress={chooseImage}
          disabled={isPickingImage}
          style={({ pressed }) => [styles.uploadBox, pressed && styles.pressed]}>
          {imageUri ? (
            <>
              <Image source={{ uri: imageUri }} style={styles.preview} />
              <View style={styles.replacePhoto}>
                <AntDesign name="camera" size={16} color={C.primary} />
                <Text style={styles.replacePhotoText}>Change photo</Text>
              </View>
            </>
          ) : (
            <>
              {isPickingImage ? (
                <ActivityIndicator color={C.accent} />
              ) : (
                <View style={styles.uploadIcon}>
                  <AntDesign name="picture" size={22} color={C.accent} />
                </View>
              )}
              <Text style={styles.uploadTitle}>{isPickingImage ? 'Opening photos…' : 'Upload a photo'}</Text>
              <Text style={styles.uploadHint}>Choose an image from your library</Text>
            </>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={submit}
          style={({ pressed }) => [styles.submitButton, pressed && styles.pressed, isSubmitting && styles.disabled]}>
          {isSubmitting ? (
            <ActivityIndicator color={C.surface} />
          ) : (
            <Text style={styles.submitText}>Continue</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function AddItem() {
  async function handleSubmit(item: AddItemSubmission) {
    // Replace this callback with the API request when the endpoint is ready.
    Alert.alert('Item details ready', `${item.category} is ready to submit.`);
  }

  return <AddItemForm onSubmit={handleSubmit} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.background,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  title: {
    color: C.text,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: C.secondary,
    fontSize: 15,
    marginTop: 7,
    marginBottom: 30,
  },
  label: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 17,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  optionSelected: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  optionText: {
    color: C.secondary,
    fontSize: 14,
    fontWeight: '500',
  },
  optionTextSelected: {
    color: C.surface,
  },
  errorText: {
    color: C.error,
    fontSize: 13,
    marginTop: 10,
  },
  imageLabel: {
    marginTop: 30,
  },
  optional: {
    color: C.secondary,
    fontSize: 13,
    fontWeight: '400',
  },
  uploadBox: {
    minHeight: 170,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C9C7BC',
    borderRadius: 18,
    backgroundColor: C.surface,
  },
  uploadIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.accentSoft,
    marginBottom: 12,
  },
  uploadTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
  },
  uploadHint: {
    color: C.secondary,
    fontSize: 12,
    marginTop: 5,
  },
  preview: {
    width: '100%',
    height: 170,
  },
  replacePhoto: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surface,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 16,
  },
  replacePhotoText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  submitButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
    borderRadius: 16,
    backgroundColor: C.primary,
  },
  submitText: {
    color: C.surface,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.65,
  },
});
