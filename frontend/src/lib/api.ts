/** Обёртка над fetch для API бэкенда. Все запросы идут на /api/v1 (в dev проксируются через Vite). */

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string; title?: string; errors?: Record<string, string[]> };
    if (data?.error) return data.error;
    if (data?.errors) {
      const first = Object.values(data.errors)[0];
      if (first?.length) return first[0];
    }
    return data?.title || `Ошибка ${response.status}`;
  } catch {
    return `Ошибка ${response.status}`;
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`/api/v1${path}`, { credentials: "include", headers: { Accept: "application/json" } });
  if (!response.ok) throw new ApiError(response.status, await parseError(response));
  return (await response.json()) as T;
}

export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new ApiError(response.status, await parseError(response));
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Что-то пошло не так. Попробуйте ещё раз.";
}

export interface LocalizedText {
  ru: string;
  en?: string | null;
}

export interface LocalizedHtml {
  ru: string;
  en?: string | null;
}

export interface LinkDto {
  label: string;
  url: string;
}

export interface ContactsDto {
  email: string;
  phone: string;
  maxChannelUrl?: string | null;
  telegramUrl?: string | null;
  vkUrl?: string | null;
  instagramUrl?: string | null;
  streamingLinks: LinkDto[];
}

export interface SiteSettings {
  description: LocalizedHtml | null;
  contacts: ContactsDto | null;
}

export interface Concert {
  id: number;
  startsAt: string;
  venue: string;
  venueEn?: string | null;
  city: string;
  cityEn?: string | null;
  ticketUrl?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  status: number;
}

export interface Track {
  id: number;
  releaseId: number;
  title: string;
  titleEn?: string | null;
  audioUrl: string;
  durationSeconds: number;
  sortOrder: number;
}

export interface Release {
  id: number;
  title: string;
  titleEn?: string | null;
  releaseDate: string;
  coverImageUrl?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  links: LinkDto[];
  tracks: Track[];
}

export interface NewsPost {
  id: number;
  title: string;
  titleEn?: string | null;
  body: string;
  bodyEn?: string | null;
  coverImageUrl?: string | null;
  publishedAt: string;
  isPublished: boolean;
}

export interface MediaItem {
  id: number;
  type: number; // 0 = photo, 1 = video
  url: string;
  externalUrl?: string | null;
  title?: string | null;
  titleEn?: string | null;
  description?: string | null;
  descriptionEn?: string | null;
  sortOrder: number;
}

export interface BandMember {
  id: number;
  name: string;
  nameEn?: string | null;
  role: string;
  roleEn?: string | null;
  bio?: string | null;
  bioEn?: string | null;
  photoUrl?: string | null;
  sortOrder: number;
}

export interface OrderRequest {
  id: number;
  name: string;
  phone: string;
  comment?: string | null;
  createdAt: string;
  status: number;
}

export interface MessageItem {
  id: number;
  name: string;
  contact: string;
  body: string;
  createdAt: string;
  status: number;
}

export const ORDER_STATUS_LABELS: Record<number, string> = {
  0: "Новый",
  1: "В обработке",
  2: "Выполнен",
  3: "Спам",
};

export const MESSAGE_STATUS_LABELS: Record<number, string> = {
  0: "Новое",
  1: "Отвечено",
  2: "Закрыто",
  3: "Спам",
};
