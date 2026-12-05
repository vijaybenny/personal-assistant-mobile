import { AntDesign, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  createOutfitRecommendation,
  getOutfitRecommendationConversations,
  getWardrobeImageUrl,
  type ConversationPageMeta,
  type OutfitRecommendationConversation,
  type OutfitRecommendation,
  type RecommendationRequest,
  type SuggestedWardrobeItem,
} from '@/services/outfitRecommendations';

const C = {
  background: '#F7F5F0',
  surface: '#FFFFFF',
  panel: '#E9E7DA',
  primary: '#59634B',
  primaryDark: '#343A2D',
  text: '#292B26',
  secondary: '#77776D',
  border: '#E6E2D9',
  error: '#A0443F',
};

type RecommendationState = 'loading' | 'error' | 'empty' | 'success';
type HistoryState = 'idle' | 'loading' | 'error' | 'empty' | 'success';

const recommendationRequests = new Map<
  string,
  Promise<OutfitRecommendation[]>
>();

function parseRequest(value: string | string[] | undefined): RecommendationRequest | null {
  if (typeof value !== 'string') return null;
  try {
    const parsed = JSON.parse(value) as Partial<RecommendationRequest>;
    if (typeof parsed.occasion !== 'string' || typeof parsed.details !== 'string') return null;
    return {
      occasion: parsed.occasion,
      details: parsed.details,
      style: typeof parsed.style === 'string' ? parsed.style : undefined,
      planned_for: typeof parsed.planned_for === 'string' ? parsed.planned_for : undefined,
      location: parsed.location ?? null,
    };
  } catch {
    return null;
  }
}

function getOrCreateRecommendationRequest(
  key: string,
  request: RecommendationRequest,
): Promise<OutfitRecommendation[]> {
  const existing = recommendationRequests.get(key);
  if (existing) return existing;

  const pending = createOutfitRecommendation(request);
  recommendationRequests.set(key, pending);
  void pending.then(
    () => {
      if (recommendationRequests.get(key) === pending) recommendationRequests.delete(key);
    },
    () => {
      if (recommendationRequests.get(key) === pending) recommendationRequests.delete(key);
    },
  );
  return pending;
}

function LoadingDots() {
  const dotValues = useMemo(() => [
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ], []);

  useEffect(() => {
    const animations = dotValues.map((value, index) => Animated.loop(
      Animated.sequence([
        Animated.delay(index * 150),
        Animated.timing(value, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0.35,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
    ));
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [dotValues]);

  return (
    <View style={styles.loadingDots} accessibilityLabel="Generating recommendation">
      {dotValues.map((value, dot) => (
        <Animated.View
          key={dot}
          style={[styles.loadingDot, { opacity: value, transform: [{ scale: value }] }]}
        />
      ))}
    </View>
  );
}

function WardrobeItemCard({ item }: { item: SuggestedWardrobeItem }) {
  const imageUri = getWardrobeImageUrl(item.image_url);
  return (
    <View style={styles.itemCard}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.itemImage} />
      ) : (
        <View style={styles.itemImagePlaceholder}>
          <MaterialCommunityIcons name="hanger" size={22} color={C.primary} />
        </View>
      )}
      <View style={styles.itemCopy}>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.itemMeta} numberOfLines={1}>
          {[item.category, item.color, item.brand].filter(Boolean).join(' · ')}
        </Text>
      </View>
    </View>
  );
}

function ConversationMessage({
  conversation,
  compact = false,
}: {
  conversation: OutfitRecommendationConversation;
  compact?: boolean;
}) {
  return (
    <View style={[styles.messageCard, compact && styles.historyMessageCard]}>
      {compact ? (
        <Text style={styles.historyDate}>{formatDate(conversation.created_at)}</Text>
      ) : null}
      <Text style={styles.messageText}>{conversation.message}</Text>
      {conversation.wardrobe_items.length > 0 ? (
        <View style={styles.itemsSection}>
          <Text style={styles.itemsHeading}>From your wardrobe</Text>
          {conversation.wardrobe_items.map((item) => (
            <WardrobeItemCard key={item.id} item={item} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function OutfitRecommendationCard({ recommendation }: { recommendation: OutfitRecommendation }) {
  const fragranceIds = new Set(recommendation.fragrance_item_ids);
  const outfitItems = recommendation.items.filter((item) => !fragranceIds.has(item.id));
  const fragranceItems = recommendation.items.filter((item) => fragranceIds.has(item.id));
  return (
    <View style={styles.messageCard}>
      <Text style={styles.recommendationTitle}>{recommendation.title}</Text>
      <Text style={styles.messageText}>{recommendation.reason}</Text>
      {recommendation.styling_tips.length > 0 ? (
        <View style={styles.tipsSection}>
          <Text style={styles.itemsHeading}>Styling tips</Text>
          {recommendation.styling_tips.map((tip, index) => (
            <Text key={`${index}-${tip}`} style={styles.tipText}>• {tip}</Text>
          ))}
        </View>
      ) : null}
      {outfitItems.length > 0 ? (
        <View style={styles.itemsSection}>
          <Text style={styles.itemsHeading}>Your outfit</Text>
          {outfitItems.map((item) => (
            <WardrobeItemCard key={item.id} item={item} />
          ))}
        </View>
      ) : null}
      {fragranceItems.length > 0 ? (
        <View style={styles.itemsSection}>
          <Text style={styles.itemsHeading}>Fragrance</Text>
          {fragranceItems.map((item) => <WardrobeItemCard key={item.id} item={item} />)}
          {recommendation.fragrance_reason ? (
            <Text style={styles.tipText}>{recommendation.fragrance_reason}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function formatDate(date: string) {
  const parsed = new Date(date);
  if (!date || Number.isNaN(parsed.getTime())) return 'Previous recommendation';
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function StateMessage({
  title,
  detail,
  onRetry,
}: {
  title: string;
  detail?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.stateMessage}>
      <Text style={styles.stateTitle}>{title}</Text>
      {detail ? <Text style={styles.stateDetail}>{detail}</Text> : null}
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function OutfitRecommendationConversationScreen() {
  const { request: requestParam, requestId: requestIdParam } =
    useLocalSearchParams<{ request?: string; requestId?: string }>();
  const request = useMemo(() => parseRequest(requestParam), [requestParam]);
  const requestId = Array.isArray(requestIdParam) ? requestIdParam[0] : requestIdParam;
  const requestKey = `${requestId ?? 'missing-id'}:${typeof requestParam === 'string' ? requestParam : ''}`;
  const [recommendationState, setRecommendationState] = useState<RecommendationState>(
    request ? 'loading' : 'error',
  );
  const [recommendations, setRecommendations] = useState<OutfitRecommendation[]>([]);
  const [recommendationError, setRecommendationError] = useState(
    request ? '' : 'This recommendation request is missing or invalid. Go back and try again.',
  );
  const [retryNumber, setRetryNumber] = useState(0);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyState, setHistoryState] = useState<HistoryState>('idle');
  const [history, setHistory] = useState<OutfitRecommendationConversation[]>([]);
  const [historyMeta, setHistoryMeta] = useState<ConversationPageMeta | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingMoreError, setLoadingMoreError] = useState(false);
  const loadedHistoryPages = useRef(new Set<number>());
  const pendingHistoryPages = useRef(new Set<number>());
  const mounted = useRef(true);
  const canLoadNextPage = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!request) return () => { active = false; };
    const key = `${requestKey}:${retryNumber}`;
    getOrCreateRecommendationRequest(key, request).then(
      (results) => {
        if (!active) return;
        setRecommendations(results);
        setRecommendationState(results.length > 0 ? 'success' : 'empty');
      },
      (error: unknown) => {
        if (!active) return;
        setRecommendationError(error instanceof Error ? error.message : 'Something went wrong.');
        setRecommendationState('error');
      },
    );

    return () => {
      active = false;
    };
  }, [request, requestKey, retryNumber]);

  const loadHistoryPage = useCallback(async (page: number) => {
    if (loadedHistoryPages.current.has(page) || pendingHistoryPages.current.has(page)) return;
    pendingHistoryPages.current.add(page);
    canLoadNextPage.current = false;
    if (page === 1) {
      setHistoryState('loading');
      setHistoryError('');
    } else {
      setLoadingMore(true);
      setLoadingMoreError(false);
    }

    try {
      const result = await getOutfitRecommendationConversations(page);
      if (!mounted.current) return;
      loadedHistoryPages.current.add(page);
      setHistory((current) => page === 1
        ? result.conversations
        : [...current, ...result.conversations.filter(
            (entry) => !current.some((existing) => existing.id === entry.id),
          )]);
      setHistoryMeta(result.meta);
      setHistoryState(result.conversations.length > 0 || page > 1 ? 'success' : 'empty');
    } catch (error: unknown) {
      if (!mounted.current) return;
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      if (page === 1) {
        setHistoryError(message);
        setHistoryState('error');
      } else {
        setHistoryError(message);
        setLoadingMoreError(true);
      }
    } finally {
      pendingHistoryPages.current.delete(page);
      if (mounted.current) setLoadingMore(false);
    }
  }, []);

  function toggleHistory() {
    const opening = !historyOpen;
    setHistoryOpen(opening);
    if (opening && historyState === 'idle') void loadHistoryPage(1);
  }

  function loadNextHistoryPage() {
    const nextPage = historyMeta?.next_page;
    if (!nextPage) return;
    canLoadNextPage.current = false;
    void loadHistoryPage(nextPage);
  }

  function renderHistoryEntry({ item }: { item: OutfitRecommendationConversation }) {
    return <ConversationMessage conversation={item} compact />;
  }

  const header = (
    <View style={styles.content}>
      <Text style={styles.screenEyebrow}>YOUR AI STYLIST</Text>
      <Text style={styles.screenTitle}>Your recommendation</Text>
      {request ? (
        <View style={styles.requestSummary}>
          <Text style={styles.requestOccasion}>{request.occasion}</Text>
          {request.style ? <Text style={styles.requestDetails}>Style: {request.style}</Text> : null}
          {request.planned_for ? (
            <Text style={styles.requestDetails}>
              Planned for {new Date(request.planned_for).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </Text>
          ) : null}
          {request.location?.name ? <Text style={styles.requestDetails}>Location: {request.location.name}</Text> : null}
          {request.details ? <Text style={styles.requestDetails}>{request.details}</Text> : null}
        </View>
      ) : null}

      {recommendationState === 'loading' ? (
        <View style={styles.loadingCard}>
          <LoadingDots />
          <Text style={styles.loadingText}>Putting your outfit together…</Text>
        </View>
      ) : null}
      {recommendationState === 'error' ? (
        <StateMessage
          title="We couldn’t create your recommendation."
          detail={recommendationError}
          onRetry={request ? () => {
            setRecommendations([]);
            setRecommendationError('');
            setRecommendationState('loading');
            setRetryNumber((attempt) => attempt + 1);
          } : undefined}
        />
      ) : null}
      {recommendationState === 'empty' ? (
        <StateMessage
          title="No outfit recommendation came back."
          detail="Try again, or add more items to your wardrobe first."
          onRetry={() => {
            setRecommendationState('loading');
            setRetryNumber((attempt) => attempt + 1);
          }}
        />
      ) : null}
      {recommendationState === 'success' ? (
        <View style={styles.recommendationList}>
          {recommendations.map((item) => (
            <OutfitRecommendationCard key={item.id} recommendation={item} />
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: historyOpen }}
        onPress={toggleHistory}
        style={styles.historyHeading}>
        <View style={styles.historyHeadingCopy}>
          <Text style={styles.historyTitle}>Previous recommendations</Text>
          <Text style={styles.historySubtitle}>
            {historyMeta ? `${historyMeta.total_count} saved` : 'Your saved outfit conversations'}
          </Text>
        </View>
        <AntDesign name={historyOpen ? 'up' : 'down'} size={16} color={C.primary} />
      </Pressable>

      {historyOpen && historyState === 'loading' ? (
        <View style={styles.historyLoading}>
          <ActivityIndicator color={C.primary} />
          <Text style={styles.stateDetail}>Loading your history…</Text>
        </View>
      ) : null}
      {historyOpen && historyState === 'error' ? (
        <StateMessage
          title="History couldn’t be loaded."
          detail={historyError}
          onRetry={() => void loadHistoryPage(1)}
        />
      ) : null}
      {historyOpen && historyState === 'empty' ? (
        <StateMessage title="No saved recommendations yet." detail="Your previous outfit ideas will appear here." />
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={historyOpen ? history : []}
        keyExtractor={(item) => item.id}
        renderItem={renderHistoryEntry}
        ListHeaderComponent={header}
        ListFooterComponent={historyOpen && history.length > 0 ? (
          <View style={styles.historyFooter}>
            {loadingMore ? <ActivityIndicator color={C.primary} /> : null}
            {loadingMoreError ? (
              <Pressable accessibilityRole="button" onPress={loadNextHistoryPage} style={styles.retryButton}>
                <Text style={styles.retryText}>Couldn’t load more · Retry</Text>
              </Pressable>
            ) : null}
            {!loadingMore && !loadingMoreError && historyMeta?.next_page ? (
              <Text style={styles.historyHint}>Scroll to load more</Text>
            ) : null}
          </View>
        ) : undefined}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onScrollBeginDrag={() => {
          canLoadNextPage.current = true;
        }}
        onMomentumScrollBegin={() => {
          canLoadNextPage.current = true;
        }}
        onEndReached={() => {
          if (historyOpen && canLoadNextPage.current && !loadingMore && historyMeta?.next_page) {
            loadNextHistoryPage();
          }
        }}
        onEndReachedThreshold={0.35}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: C.background },
  listContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32 },
  content: { gap: 12 },
  screenEyebrow: { color: C.primary, fontSize: 11, letterSpacing: 0.65 },
  screenTitle: { color: C.text, fontSize: 27, fontWeight: '700', letterSpacing: -0.45 },
  requestSummary: { padding: 13, borderRadius: 13, backgroundColor: C.panel, gap: 3 },
  requestOccasion: { color: C.primaryDark, fontSize: 14, fontWeight: '600', textTransform: 'capitalize' },
  requestDetails: { color: C.secondary, fontSize: 13, lineHeight: 18 },
  loadingCard: {
    minHeight: 124,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    backgroundColor: C.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: C.border,
  },
  loadingDots: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  loadingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  loadingText: { color: C.secondary, fontSize: 14 },
  recommendationList: { gap: 12 },
  recommendationTitle: { color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 9 },
  messageCard: {
    padding: 16,
    borderRadius: 17,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  historyMessageCard: { marginTop: 10 },
  historyDate: { color: C.secondary, fontSize: 11, marginBottom: 9 },
  messageText: { color: C.text, fontSize: 15, lineHeight: 23 },
  itemsSection: { gap: 8, marginTop: 17 },
  tipsSection: { gap: 8, marginTop: 17 },
  tipText: { color: C.secondary, fontSize: 13, lineHeight: 19 },
  itemsHeading: { color: C.primary, fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },
  itemCard: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#F7F6F1',
  },
  itemImage: { width: 48, height: 48, borderRadius: 9, backgroundColor: C.panel },
  itemImagePlaceholder: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: C.panel,
  },
  itemCopy: { flex: 1, gap: 4 },
  itemName: { color: C.text, fontSize: 13, fontWeight: '600' },
  itemMeta: { color: C.secondary, fontSize: 11 },
  stateMessage: { alignItems: 'flex-start', padding: 16, borderRadius: 15, backgroundColor: C.surface },
  stateTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  stateDetail: { color: C.secondary, fontSize: 13, lineHeight: 19, marginTop: 5 },
  retryButton: { alignSelf: 'flex-start', marginTop: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.panel },
  retryText: { color: C.primaryDark, fontSize: 13, fontWeight: '600' },
  historyHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    padding: 15,
    borderRadius: 15,
    backgroundColor: C.panel,
  },
  historyHeadingCopy: { gap: 4 },
  historyTitle: { color: C.text, fontSize: 15, fontWeight: '700' },
  historySubtitle: { color: C.secondary, fontSize: 12 },
  historyLoading: { minHeight: 95, alignItems: 'center', justifyContent: 'center', gap: 9 },
  historyFooter: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  historyHint: { color: C.secondary, fontSize: 12 },
});
