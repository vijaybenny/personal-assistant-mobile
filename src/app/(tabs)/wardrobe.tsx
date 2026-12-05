import { AntDesign } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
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
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ROUTES } from '@/constants/routes';
import { AppColors, Spacing } from '@/constants/theme';
import {
    deleteWardrobeItem,
    getWardrobeItemImageUrl,
    getWardrobeItems,
    type WardrobeItem,
    type WardrobePageMeta,
} from '@/services/wardrobeItems';
import { globalStyles } from '@/styles/theme';

const FILTERS = [
  { label: 'All', category: undefined },
  { label: 'Shirt', category: 'shirt' },
  { label: 'T-shirt', category: 'tshirt' },
  { label: 'Pant', category: 'pant' },
  { label: 'Shoes', category: 'shoes' },
  { label: 'Sandals', category: 'sandals' },
  { label: 'Perfume', category: 'perfume' },
] as const;
type CategoryFilter = (typeof FILTERS)[number]['category'];

function getDisplayCategory(category: string): string {
  const normalized = category.trim().toLowerCase();
  if (['shirt', 't-shirt', 'tshirt', 'pant', 'clothes', 'clothing'].includes(normalized)) return 'Clothes';
  if (['shoes', 'shoe', 'sandals', 'footwear'].includes(normalized)) return 'Footwear';
  if (['perfume', 'perfumes'].includes(normalized)) return 'Perfumes';
  return category ? category[0].toUpperCase() + category.slice(1) : 'Item';
}

function getItemIcon(category: string): keyof typeof AntDesign.glyphMap {
  const group = getDisplayCategory(category);
  if (group === 'Clothes') return 'skin';
  if (group === 'Footwear') return 'shopping';
  if (group === 'Perfumes') return 'experiment';
  return 'appstore';
}

export default function Wardrobe() {
  const { colorScheme } = useAppTheme();
  const C = AppColors[colorScheme];
  const styles = useMemo(() => createStyles(C), [C]);
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [meta, setMeta] = useState<WardrobePageMeta | null>(null);
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>(undefined);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const pendingPage = useRef<number | null>(null);
  const requestGeneration = useRef(0);
  const deletingIdsRef = useRef(new Set<string>());
  const router = useRouter();

  const loadFirstPage = useCallback(async () => {
      const generation = ++requestGeneration.current;
      setIsLoading(true);
      setLoadError('');
      setItems([]);
      setMeta(null);
      pendingPage.current = null;
      setIsLoadingMore(false);
      setLoadMoreError(false);
      try {
        const result = await getWardrobeItems(1, activeFilter);
        if (requestGeneration.current !== generation) return;
        setItems(result.items);
        setMeta(result.meta);
      } catch (error: unknown) {
        if (requestGeneration.current !== generation) return;
        setLoadError(error instanceof Error ? error.message : 'Could not load your wardrobe.');
      } finally {
        if (requestGeneration.current === generation) setIsLoading(false);
      }
    }, [activeFilter]);

  useFocusEffect(useCallback(() => {
    void loadFirstPage();
    return () => {
      requestGeneration.current += 1;
    };
  }, [loadFirstPage]));

  const filteredItems = useMemo(() => items.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [item.name, item.category, item.brand, item.color]
      .some((value) => value?.toLowerCase().includes(query));
    return matchesSearch;
  }), [items, search]);

  const loadNextPage = useCallback(async () => {
    const page = meta?.next_page;
    if (!page || pendingPage.current !== null) return;
    const generation = requestGeneration.current;
    pendingPage.current = page;
    setIsLoadingMore(true);
    setLoadMoreError(false);
    try {
      const result = await getWardrobeItems(page, activeFilter);
      if (requestGeneration.current !== generation) return;
      setItems((current) => [
        ...current,
        ...result.items.filter((item) => !current.some((existing) => existing.id === item.id)),
      ]);
      setMeta(result.meta);
    } catch {
      if (requestGeneration.current !== generation) return;
      setLoadMoreError(true);
    } finally {
      if (requestGeneration.current === generation) {
        pendingPage.current = null;
        setIsLoadingMore(false);
      }
    }
  }, [activeFilter, meta?.next_page]);

  async function removeItem(item: WardrobeItem) {
    if (deletingIdsRef.current.has(item.id)) return;
    deletingIdsRef.current.add(item.id);
    setDeletingIds(new Set(deletingIdsRef.current));
    try {
      await deleteWardrobeItem(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setMeta((current) => current ? {
        ...current,
        total_count: Math.max(0, current.total_count - 1),
      } : current);
    } catch (error: unknown) {
      Alert.alert(
        'Could not delete item',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      deletingIdsRef.current.delete(item.id);
      setDeletingIds(new Set(deletingIdsRef.current));
    }
  }

  function renderItem({ item }: { item: WardrobeItem }) {
    const imageUrl = getWardrobeItemImageUrl(item.image_url);
    const deleting = deletingIds.has(item.id);
    const displayCategory = getDisplayCategory(item.category);
    const detail = [item.color, item.brand].filter(Boolean).join(' · ') || displayCategory;
    return (
      <View style={styles.itemCard}>
        <View style={[styles.itemVisual, !imageUrl && styles.itemVisualFallback]}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.itemImage} resizeMode="cover" />
          ) : (
            <AntDesign name={getItemIcon(item.category)} size={34} color={C.primary} />
          )}
          <View style={styles.categoryTag}>
            <Text style={styles.categoryTagText}>{displayCategory}</Text>
          </View>
        </View>

        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.itemDetail} numberOfLines={1}>{detail}</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.name}`}
          onPress={() => void removeItem(item)}
          disabled={deleting}
          hitSlop={8}
          style={styles.moreButton}>
          {deleting ? (
            <ActivityIndicator size="small" color={C.secondary} />
          ) : (
            <AntDesign name="delete" size={17} color={C.secondary} />
          )}
        </Pressable>
      </View>
    );
  }

  const listEmpty = isLoading ? (
    <View style={styles.stateBox}>
      <ActivityIndicator color={C.accent} />
      <Text style={styles.stateDescription}>Loading your wardrobe…</Text>
    </View>
  ) : loadError ? (
    <View style={styles.stateBox}>
      <AntDesign name="warning" size={32} color={C.accent} />
      <Text style={styles.emptyTitle}>Couldn’t load your wardrobe</Text>
      <Text style={styles.stateDescription}>{loadError}</Text>
      <Pressable onPress={() => void loadFirstPage()} style={styles.retryButton}>
        <Text style={styles.retryButtonText}>Try again</Text>
      </Pressable>
    </View>
  ) : items.length === 0 && !activeFilter ? (
    <View style={styles.stateBox}>
      <AntDesign name="inbox" size={36} color={C.accent} />
      <Text style={styles.emptyTitle}>Your wardrobe is empty</Text>
      <Text style={styles.stateDescription}>Add a clothing item, footwear, or perfume to get started.</Text>
    </View>
  ) : (
    <View style={styles.stateBox}>
          <AntDesign name="search" size={30} color={C.accent} />
      <Text style={styles.emptyTitle}>No matching items</Text>
      <Text style={styles.stateDescription}>Try a different category or search term.</Text>
    </View>
  );

  return (
    <SafeAreaView style={[globalStyles.safeArea, { backgroundColor: C.background }]}>
      <ThemedView style={[globalStyles.container, { backgroundColor: C.background }]}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>Wardrobe</ThemedText>
          {meta ? <Text style={styles.itemCount}>{meta.total_count} items</Text> : null}
        </View>

        <View style={styles.searchBox}>
          <AntDesign name="search" size={17} color={C.secondary} />
          <TextInput
            accessibilityLabel="Search wardrobe"
            placeholder="Search your wardrobe"
            placeholderTextColor={C.secondary}
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>

        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={(
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filters}>
              {FILTERS.map((filter) => {
                const selected = activeFilter === filter.category;
                return (
                  <Pressable
                    key={filter.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setActiveFilter(filter.category)}
                    style={[styles.filterChip, selected && styles.filterChipActive]}>
                    <Text style={[styles.filterText, selected && styles.filterTextActive]}>{filter.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={isLoadingMore || loadMoreError || meta?.next_page ? (
            <View style={styles.listFooter}>
              {isLoadingMore ? <ActivityIndicator color={C.accent} /> : null}
              {loadMoreError ? (
                <Pressable onPress={() => void loadNextPage()} style={styles.retryButton}>
                  <Text style={styles.retryButtonText}>Couldn’t load more · Retry</Text>
                </Pressable>
              ) : null}
            </View>
          ) : undefined}
          onEndReached={() => {
            if (!loadMoreError) void loadNextPage();
          }}
          onEndReachedThreshold={0.35}
        />
      </ThemedView>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(ROUTES.ADD_WARDROBE_ITEM)}
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
        <AntDesign name="plus" size={20} color={C.onPrimary} />
        <Text style={styles.addButtonText}>Add item</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function createStyles(C: (typeof AppColors)[keyof typeof AppColors]) {
  return StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
  },
  title: { fontSize: 32, fontWeight: '700', color: C.text, letterSpacing: -0.8 },
  itemCount: { color: C.secondary, fontSize: 12 },
  searchBox: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.surface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 13,
    marginBottom: 15,
  },
  searchInput: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 0 },
  filters: { flexDirection: 'row', gap: 8, paddingBottom: 15 },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 24,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  filterChipActive: { backgroundColor: C.primary, borderColor: C.primary },
  filterText: { color: C.secondary, fontSize: 12, fontWeight: '600' },
  filterTextActive: { color: C.onPrimary },
  gridRow: { gap: 13 },
  gridContent: { paddingBottom: 100, gap: 13, flexGrow: 1 },
  itemCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  itemVisual: { height: 142, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  itemVisualFallback: { backgroundColor: C.accentSoft },
  itemImage: { width: '100%', height: '100%' },
  categoryTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: C.surface,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  categoryTagText: { fontSize: 9, fontWeight: '700', color: C.primary },
  itemInfo: { paddingHorizontal: 11, paddingTop: 12, paddingBottom: 14 },
  itemName: { fontSize: 13, fontWeight: '700', color: C.text },
  itemDetail: { fontSize: 10, color: C.secondary, marginTop: 5 },
  moreButton: { position: 'absolute', right: 8, bottom: 10, padding: 5, minWidth: 25, minHeight: 25 },
  stateBox: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 48, gap: 10 },
  emptyTitle: { color: C.text, fontSize: 17, fontWeight: '700', marginTop: 3, textAlign: 'center' },
  stateDescription: { color: C.secondary, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  retryButton: { marginTop: 6, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.accentSoft },
  retryButtonText: { color: C.primary, fontSize: 13, fontWeight: '700' },
  listFooter: { minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  addButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    left: 20,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    elevation: 4,
  },
  addButtonPressed: { opacity: 0.85 },
  addButtonText: { fontSize: 14, fontWeight: '700', color: C.onPrimary },
  });
}
