import { authenticatedFetch } from './authenticatedFetch';

export type WardrobeItem = {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  color: string | null;
  created_at: string | null;
  updated_at: string | null;
  image_url: string | null;
};

export type WardrobePageMeta = {
  current_page: number;
  total_pages: number;
  total_count: number;
  per_page: number;
  next_page: number | null;
  previous_page: number | null;
};

export type WardrobePage = {
  items: WardrobeItem[];
  meta: WardrobePageMeta;
};

export type WardrobeItemsMeta = {
  shirt: number;
  tshirt: number;
  pant: number;
  shoes: number;
  sandals: number;
  perfume: number;
};

export type CreateWardrobeItemInput = {
  name: string;
  category: string;
  imageUri: string | null;
};

export type UpdateWardrobeItemInput = Partial<CreateWardrobeItemInput>;

type ApiBody = {
  success?: boolean;
  message?: string;
  errors?: { detail?: string }[];
  data?: unknown;
  meta?: Record<string, unknown>;
};

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

function getApiUrl() {
  if (!API_URL) throw new Error('EXPO_PUBLIC_API_URL is not configured.');
  return API_URL;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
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
        `Wardrobe request failed with status ${response.status}`,
    );
  }
  return body;
}

export function serializeWardrobeItem(value: unknown): WardrobeItem {
  let resource = asRecord(value);
  if (!resource) throw new Error('The server returned an invalid wardrobe item.');
  const nestedData = asRecord(resource.data);
  if (nestedData) resource = nestedData;
  const attributes = asRecord(resource.attributes) ?? resource;
  const id = attributes.id ?? resource.id;
  if (id === undefined || id === null || typeof attributes.name !== 'string') {
    throw new Error('The server response is missing wardrobe item details.');
  }

  return {
    id: String(id),
    name: attributes.name,
    category: String(attributes.category ?? ''),
    brand: typeof attributes.brand === 'string' ? attributes.brand : null,
    color: typeof attributes.color === 'string' ? attributes.color : null,
    created_at: typeof attributes.created_at === 'string' ? attributes.created_at : null,
    updated_at: typeof attributes.updated_at === 'string' ? attributes.updated_at : null,
    image_url: typeof attributes.image_url === 'string' ? attributes.image_url : null,
  };
}

function serializeWardrobeList(data: unknown): WardrobeItem[] {
  if (!Array.isArray(data)) return data ? [serializeWardrobeItem(data)] : [];
  return data.map(serializeWardrobeItem);
}

function serializePageMeta(meta: Record<string, unknown> | null, page: number): WardrobePageMeta {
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

function itemImageUrl(uri: string): { uri: string; name: string; type: string } {
  const path = uri.split('?')[0];
  const extension = path.split('.').pop()?.toLowerCase();
  const allowedTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    heic: 'image/heic',
  };
  const fileExtension = extension && allowedTypes[extension] ? extension : 'jpg';
  return {
    uri,
    name: `wardrobe-item.${fileExtension}`,
    type: allowedTypes[fileExtension] ?? 'image/jpeg',
  };
}

function buildItemBody(input: UpdateWardrobeItemInput, multipart: boolean) {
  if (!multipart) {
    const wardrobeItem: Record<string, string> = {};
    if (input.name !== undefined) wardrobeItem.name = input.name;
    if (input.category !== undefined) wardrobeItem.category = input.category;
    return JSON.stringify({ wardrobe_item: wardrobeItem });
  }

  const form = new FormData();
  if (input.name !== undefined) form.append('wardrobe_item[name]', input.name);
  if (input.category !== undefined) form.append('wardrobe_item[category]', input.category);
  if (input.imageUri) {
    form.append(
      'wardrobe_item[image]',
      itemImageUrl(input.imageUri) as unknown as Blob,
    );
  }
  return form;
}

export async function getWardrobeItems(page = 1, category?: string): Promise<WardrobePage> {
  const query = new URLSearchParams({ page: String(page) });
  if (category) query.set('category', category);
  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/wardrobe_items?${query.toString()}`, {
    headers: { Accept: 'application/vnd.api+json, application/json' },
  });
  const body = await readResponse(response);
  return {
    items: serializeWardrobeList(body.data),
    meta: serializePageMeta(asRecord(body.meta), page),
  };
}

export async function getWardrobeItemsMeta(): Promise<WardrobeItemsMeta> {
  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/wardrobe_items/meta`, {
    headers: { Accept: 'application/vnd.api+json, application/json' },
  });
  const body = await readResponse(response);
  const meta = asRecord(body.meta);
  if (!meta) throw new Error('The server response is missing wardrobe item counts.');

  const count = (key: keyof WardrobeItemsMeta) => {
    const value = Number(meta[key] ?? 0);
    return Number.isFinite(value) ? value : 0;
  };

  return {
    shirt: count('shirt'),
    tshirt: count('tshirt'),
    pant: count('pant'),
    shoes: count('shoes'),
    sandals: count('sandals'),
    perfume: count('perfume'),
  };
}

export async function getWardrobeItem(id: string): Promise<WardrobeItem> {
  const response = await authenticatedFetch(
    `${getApiUrl()}/api/v1/wardrobe_items/${encodeURIComponent(id)}`,
    { headers: { Accept: 'application/vnd.api+json, application/json' } },
  );
  const body = await readResponse(response);
  return serializeWardrobeItem(body.data);
}

export async function createWardrobeItem(input: CreateWardrobeItemInput): Promise<WardrobeItem> {
  const multipart = Boolean(input.imageUri);
  const response = await authenticatedFetch(`${getApiUrl()}/api/v1/wardrobe_items`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.api+json, application/json',
      ...(multipart ? {} : { 'Content-Type': 'application/json' }),
    },
    body: buildItemBody(input, multipart),
  });
  const body = await readResponse(response);
  return serializeWardrobeItem(body.data);
}

export async function updateWardrobeItem(
  id: string,
  input: UpdateWardrobeItemInput,
): Promise<WardrobeItem> {
  const multipart = Boolean(input.imageUri);
  const response = await authenticatedFetch(
    `${getApiUrl()}/api/v1/wardrobe_items/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: {
        Accept: 'application/vnd.api+json, application/json',
        ...(multipart ? {} : { 'Content-Type': 'application/json' }),
      },
      body: buildItemBody(input, multipart),
    },
  );
  const body = await readResponse(response);
  return serializeWardrobeItem(body.data);
}

export async function deleteWardrobeItem(id: string): Promise<void> {
  const response = await authenticatedFetch(
    `${getApiUrl()}/api/v1/wardrobe_items/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Accept: 'application/vnd.api+json, application/json' },
    },
  );
  await readResponse(response);
}

export function getWardrobeItemImageUrl(path: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  if (!API_URL) return null;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

