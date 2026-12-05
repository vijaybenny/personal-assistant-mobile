import { authenticatedFetch } from './authenticatedFetch';
import { getCurrentDeviceLocation } from './location';
import { getWardrobeItem } from './wardrobeItems';
import type { PreferredLocation } from './location';

export type RecommendationRequest = {
  occasion: string;
  details: string;
  style?: string;
  planned_for?: string;
  location?: PreferredLocation | null;
};

export type SuggestedWardrobeItem = {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  color: string | null;
  image_url: string | null;
};

export type OutfitRecommendationConversation = {
  id: string;
  message: string;
  occasion: string;
  created_at: string;
  wardrobe_items: SuggestedWardrobeItem[];
};

export type OutfitRecommendation = {
  id: string;
  title: string;
  reason: string;
  styling_tips: string[];
  items: SuggestedWardrobeItem[];
  item_ids: string[];
  fragrance_item_ids: string[];
  fragrance_reason: string | null;
};

export type ConversationPageMeta = {
  current_page: number;
  total_pages: number;
  total_count: number;
  per_page: number;
  next_page: number | null;
  previous_page: number | null;
};

export type ConversationPage = {
  conversations: OutfitRecommendationConversation[];
  meta: ConversationPageMeta;
};

type JsonApiResource = {
  id?: string | number;
  attributes?: Record<string, unknown>;
  data?: JsonApiResource | null;
};

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

type ApiBody = {
  success?: boolean;
  message?: string;
  errors?: { detail?: string }[];
  data?: unknown;
  outfits?: unknown;
  meta?: Record<string, unknown>;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function getApiUrl() {
  if (!API_URL) throw new Error('EXPO_PUBLIC_API_URL is not configured.');
  return API_URL;
}

async function readResponse(response: Response): Promise<ApiBody> {
  let body: ApiBody = {};
  try {
    body = asRecord(await response.json()) as ApiBody ?? {};
  } catch {
    // Keep the HTTP status as the useful error when the server returns no JSON.
  }

  if (!response.ok || body.success === false) {
    throw new Error(
      body.errors?.[0]?.detail ?? body.message ??
        `Request failed with status ${response.status}`,
    );
  }
  return body;
}

function unwrapResource(value: unknown): JsonApiResource | null {
  if (!value || typeof value !== 'object') return null;
  const resource = value as JsonApiResource;
  if (resource.data && typeof resource.data === 'object') return resource.data;
  return resource;
}

function serializeWardrobeItem(value: unknown): SuggestedWardrobeItem | null {
  const resource = unwrapResource(value);
  if (!resource) return null;
  const attributes = resource.attributes ?? (resource as Record<string, unknown>);
  const id = attributes.id ?? resource.id;
  if (id === undefined || id === null) return null;
  return {
    id: String(id),
    name: String(attributes.name ?? 'Wardrobe item'),
    category: String(attributes.category ?? 'Item'),
    brand: typeof attributes.brand === 'string' ? attributes.brand : null,
    color: typeof attributes.color === 'string' ? attributes.color : null,
    image_url: typeof attributes.image_url === 'string' ? attributes.image_url : null,
  };
}

export function serializeOutfitRecommendationConversation(
  value: unknown,
): OutfitRecommendationConversation {
  const resource = unwrapResource(value);
  if (!resource) throw new Error('The server returned an invalid conversation.');
  const attributes = resource.attributes ?? (resource as Record<string, unknown>);
  const id = attributes.id ?? resource.id;
  if (id === undefined || id === null || typeof attributes.message !== 'string') {
    throw new Error('The server response is missing conversation details.');
  }
  const rawItems = attributes.wardrobe_items;
  const wardrobeItems = Array.isArray(rawItems)
    ? rawItems.map(serializeWardrobeItem)
        .filter((item): item is SuggestedWardrobeItem => item !== null)
    : [];
  return {
    id: String(id),
    message: attributes.message,
    occasion: String(attributes.occasion ?? ''),
    created_at: String(attributes.created_at ?? ''),
    wardrobe_items: wardrobeItems,
  };
}

export function serializeOutfitRecommendation(value: unknown): OutfitRecommendation {
  const resource = unwrapResource(value);
  if (!resource) throw new Error('The server returned an invalid outfit recommendation.');
  const attributes = resource.attributes ?? (resource as Record<string, unknown>);
  const id = attributes.id ?? resource.id ?? 'outfit';
  if (
    typeof attributes.title !== 'string' ||
    typeof attributes.reason !== 'string'
  ) {
    throw new Error('The server response is missing outfit recommendation details.');
  }

  const rawItems = attributes.items;
  const items = Array.isArray(rawItems)
    ? rawItems.map(serializeWardrobeItem)
        .filter((item): item is SuggestedWardrobeItem => item !== null)
    : [];
  const rawTips = attributes.styling_tips;
  const stylingTips = Array.isArray(rawTips)
    ? rawTips.filter((tip): tip is string => typeof tip === 'string')
    : [];

  const rawItemIds = Array.isArray(attributes.item_ids) ? attributes.item_ids : [];
  const itemIds = rawItemIds
    .filter((itemId) => typeof itemId === 'string' || typeof itemId === 'number')
    .map(String);
  const rawFragranceIds = Array.isArray(attributes.fragrance_item_ids)
    ? attributes.fragrance_item_ids
    : [];
  const fragranceIds = rawFragranceIds
    .filter((itemId) => typeof itemId === 'string' || typeof itemId === 'number')
    .map(String);

  return {
    id: String(id),
    title: attributes.title,
    reason: attributes.reason,
    styling_tips: stylingTips,
    items,
    item_ids: itemIds,
    fragrance_item_ids: fragranceIds,
    fragrance_reason: typeof attributes.fragrance_reason === 'string'
      ? attributes.fragrance_reason
      : null,
  };
}

async function resolveRecommendationItems(
  recommendation: OutfitRecommendation,
): Promise<OutfitRecommendation> {
  const embeddedById = new Map(recommendation.items.map((item) => [item.id, item]));
  const ids = recommendation.item_ids.length > 0
    ? recommendation.item_ids
    : recommendation.items.map((item) => item.id);
  const items = await Promise.all(ids.map(async (id) => {
    const embedded = embeddedById.get(id);
    if (embedded) return embedded;
    return getWardrobeItem(id);
  }));
  const resolvedIds = new Set(items.map((item) => item.id));
  const fragranceIds = recommendation.fragrance_item_ids.filter((id) => resolvedIds.has(id));
  return { ...recommendation, items, fragrance_item_ids: fragranceIds };
}

function serializeConversationList(data: unknown): OutfitRecommendationConversation[] {
  if (!Array.isArray(data)) return data ? [serializeOutfitRecommendationConversation(data)] : [];
  return data.map(serializeOutfitRecommendationConversation);
}

function serializeMeta(meta: Record<string, unknown> | undefined, page: number): ConversationPageMeta {
  const currentPage = Number(meta?.current_page ?? page);
  return {
    current_page: currentPage,
    total_pages: Number(meta?.total_pages ?? currentPage),
    total_count: Number(meta?.total_count ?? 0),
    per_page: Number(meta?.per_page ?? 20),
    next_page: meta?.next_page == null ? null : Number(meta.next_page),
    previous_page: meta?.previous_page == null ? null : Number(meta.previous_page),
  };
}

export async function createOutfitRecommendation(
  request: RecommendationRequest,
): Promise<OutfitRecommendation[]> {
  let location = request.location ?? null;
  try {
    const gpsLocation = await getCurrentDeviceLocation();
    if (gpsLocation) location = gpsLocation;
  } catch {
    // Location is optional. Preserve the saved preference when device location fails.
  }

  const payload: Record<string, unknown> = {
    occasion: request.occasion,
    style: request.style?.toLowerCase() ?? 'smart',
    preferences: request.details,
    excluded_item_ids: [],
  };
  if (request.planned_for) payload.planned_for = request.planned_for;
  if (location) payload.location = location;

  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/outfit_recommendations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/vnd.api+json, application/json',
    },
    body: JSON.stringify({
      outfit_recommendation: payload,
    }),
  });
  const body = await readResponse(response);
  const root = asRecord(body.data);
  const rawRecommendations = Array.isArray(body.outfits)
    ? body.outfits
    : Array.isArray(root?.outfits)
      ? root.outfits
      : Array.isArray(body.data)
        ? body.data
        : body.data
          ? [body.data]
          : [];
  return Promise.all(rawRecommendations.map((value, index) => {
    const recommendation = serializeOutfitRecommendation(value);
    if (recommendation.id === 'outfit') recommendation.id = `outfit-${index + 1}`;
    return resolveRecommendationItems(recommendation);
  }));
}

export async function getOutfitRecommendationConversations(
  page: number,
): Promise<ConversationPage> {
  const response = await authenticatedFetch(
    `${getApiUrl()}/api/v1/outfit_recommendation_conversations?page=${page}`,
    {
      headers: { Accept: 'application/vnd.api+json, application/json' },
    },
  );
  const body = await readResponse(response);
  return {
    conversations: serializeConversationList(body.data),
    meta: serializeMeta(asRecord(body.meta) ?? undefined, page),
  };
}

export async function getOutfitRecommendationConversation(
  id: string,
): Promise<OutfitRecommendationConversation> {
  const response = await authenticatedFetch(
    `${getApiUrl()}/api/v1/outfit_recommendation_conversations/${encodeURIComponent(id)}`,
    {
      headers: { Accept: 'application/vnd.api+json, application/json' },
    },
  );
  const body = await readResponse(response);
  return serializeOutfitRecommendationConversation(body.data);
}

export function getWardrobeImageUrl(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (!API_URL) return null;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}
