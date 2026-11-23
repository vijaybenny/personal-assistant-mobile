export type RecommendationRequest = {
  occasion: string;
  details: string;
};

export type OutfitRecommendation = {
  id: string;
  title: string;
  reason: string;
  styling_tips: string[];
  items: {
    id: number;
    name: string;
    category: string;
    color: string;
  }[];
};

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export async function getOutfitRecommendations(
  request: RecommendationRequest,
): Promise<OutfitRecommendation[]> {
  if (!API_URL) {
    throw new Error('EXPO_PUBLIC_API_URL is not configured.');
  }

  const response = await fetch(
    `${API_URL}/api/v1/outfit_recommendations`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/vnd.api+json, application/json',
      },
      body: JSON.stringify({
        outfit_recommendation: {
          occasion: request.occasion,
          style: 'smart',
          preferences: request.details,
          excluded_item_ids: [],
        },
      }),
    },
  );

  const body = await response.json();

  if (!response.ok) {
    throw new Error(
      body?.errors?.[0]?.detail ??
        body?.message ??
        `Request failed with status ${response.status}`,
    );
  }

  // JSON:API resource objects store attributes under `attributes`.
  const resources = Array.isArray(body.data)
    ? body.data
    : body.data
      ? [body.data]
      : [];

  return resources.map((resource: any) => ({
    id: resource.id,
    ...resource.attributes,
  }));
}