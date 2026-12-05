import { AntDesign } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/components/app-theme';
import { AppColors } from '@/constants/theme';
import { globalStyles } from '@/styles/theme';
import { createWardrobeItem } from '@/services/wardrobeItems';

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
  name: string;
  category: ItemType;
  imageUri: string | null;
};

type AddItemFormProps = {
  onSubmit: (item: AddItemSubmission) => void | Promise<void>;
};

export function AddItemForm({ onSubmit }: AddItemFormProps) {
  const { colorScheme } = useAppTheme();
  const C = AppColors[colorScheme];
  const styles = useMemo(() => createStyles(C), [C]);
  const [name, setName] = useState('');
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
    if (!name.trim()) {
      setError('Enter a name for this item.');
      return;
    }
    if (!category) {
      setError('Choose an item category to continue.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), category, imageUri });
    } catch (submitError) {
      Alert.alert(
        'Could not add item',
        submitError instanceof Error ? submitError.message : 'Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: C.background }]}>
      <ScrollView
        style={[globalStyles.container, { backgroundColor: C.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Add item</Text>
        <Text style={styles.subtitle}>Add a piece to your wardrobe.</Text>

        <Text style={styles.label}>Name</Text>
        <TextInput
          accessibilityLabel="Item name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setError(null);
          }}
          placeholder="e.g. Light blue oxford shirt"
          placeholderTextColor={C.secondary}
          returnKeyType="done"
          style={styles.nameInput}
        />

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
            <ActivityIndicator color={C.onPrimary} />
          ) : (
            <Text style={styles.submitText}>Continue</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function AddItem() {
  const router = useRouter();

  async function handleSubmit(item: AddItemSubmission) {
    await createWardrobeItem({
      name: item.name,
      category: item.category.toLowerCase(),
      imageUri: item.imageUri,
    });
    router.back();
  }

  return <AddItemForm onSubmit={handleSubmit} />;
}

function createStyles(C: (typeof AppColors)[keyof typeof AppColors]) {
  return StyleSheet.create({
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
  nameInput: {
    minHeight: 48,
    marginBottom: 22,
    paddingHorizontal: 13,
    borderRadius: 11,
    color: C.text,
    backgroundColor: C.surface,
    fontSize: 14,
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
    color: C.onPrimary,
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
    borderColor: C.border,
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
    color: C.onPrimary,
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
}
