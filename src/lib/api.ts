import { clearToken, getToken } from './auth';
import type {
  AnniversaryNode,
  MediaInput,
  PetProfile,
  TimelineListResponse,
  TimelineNode,
  Trip,
  TripExpense,
  TripExpenseSummary,
  TripListItem,
  TripOverview,
  TripStop,
} from './types';

const API_BASE = '/api';

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = 'Request failed';
    try {
      const data = await res.json();
      message = data.error || message;
    } catch {
      // ignore
    }
    throw new ApiError(message, res.status);
  }

  return res.json();
}

// Public API
export function fetchPet(): Promise<PetProfile> {
  return request<PetProfile>('/pet');
}

export function fetchTimeline(params?: {
  order?: 'asc' | 'desc';
  limit?: number;
  cursor?: string;
  tag?: string;
}): Promise<TimelineListResponse> {
  const search = new URLSearchParams();
  if (params?.order) search.set('order', params.order);
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.cursor) search.set('cursor', params.cursor);
  if (params?.tag) search.set('tag', params.tag);
  const qs = search.toString();
  return request<TimelineListResponse>(`/timeline${qs ? `?${qs}` : ''}`);
}

export function fetchTimelineNode(id: number): Promise<TimelineNode> {
  return request<TimelineNode>(`/timeline/${id}`);
}

export function fetchAnniversaries(): Promise<{ nodes: AnniversaryNode[] }> {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  return request(`/timeline/anniversary?date=${date}`);
}

// Admin API
export function adminLogin(password: string): Promise<{ token: string }> {
  return request('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export function adminFetchPet(): Promise<PetProfile> {
  return request<PetProfile>('/admin/pet', {}, true);
}

export function adminUpdatePet(data: Partial<PetProfile>): Promise<PetProfile> {
  return request<PetProfile>(
    '/admin/pet',
    { method: 'PUT', body: JSON.stringify(data) },
    true,
  );
}

export function adminFetchTimeline(order: 'asc' | 'desc' = 'desc'): Promise<{ nodes: TimelineNode[] }> {
  return request(`/admin/timeline?order=${order}`, {}, true);
}

export function adminCreateNode(data: {
  title: string;
  content?: string;
  event_date: string;
  location?: string;
  tags?: string[];
  cover_url?: string;
  visibility?: 'public' | 'private';
  sort_order?: number;
  media?: MediaInput[];
}): Promise<TimelineNode> {
  return request<TimelineNode>(
    '/admin/timeline',
    { method: 'POST', body: JSON.stringify(data) },
    true,
  );
}

export function adminUpdateNode(
  id: number,
  data: Partial<{
    title: string;
    content: string;
    event_date: string;
    location: string;
    tags: string[];
    cover_url: string;
    visibility: 'public' | 'private';
    sort_order: number;
    media: MediaInput[];
  }>,
): Promise<TimelineNode> {
  return request<TimelineNode>(
    `/admin/timeline/${id}`,
    { method: 'PUT', body: JSON.stringify(data) },
    true,
  );
}

export function adminDeleteNode(id: number): Promise<{ success: boolean }> {
  return request(`/admin/timeline/${id}`, { method: 'DELETE' }, true);
}

export type UploadFolder = 'dog' | 'trip';

export interface UploadImageResult {
  url: string;
  thumbnail_url: string;
  key: string;
}

type UploadProgressCallback = (loaded: number, total: number) => void;

function uploadWithProgress<T>(
  path: string,
  form: FormData,
  onProgress?: UploadProgressCallback,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open('POST', path);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded, event.total);
    };

    xhr.onerror = () => reject(new ApiError('网络错误，请检查网络后重试', 0));
    xhr.onload = () => {
      let body: { error?: string } = {};
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        // ignore
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        if (xhr.status === 401) clearToken();
        reject(new ApiError(body.error || xhr.statusText || '上传失败', xhr.status));
        return;
      }

      resolve(body as T);
    };

    xhr.send(form);
  });
}

export async function adminUploadImage(
  file: File,
  folder: UploadFolder,
  options: {
    thumbnail: File;
    capturedAt?: string;
    onProgress?: UploadProgressCallback;
  },
): Promise<UploadImageResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('thumbnail', options.thumbnail);
  form.append('folder', folder);
  form.append(
    'capturedAt',
    options.capturedAt ?? new Date(file.lastModified).toISOString(),
  );

  return uploadWithProgress<UploadImageResult>(
    `${API_BASE}/admin/media/upload`,
    form,
    options.onProgress,
  );
}

// Trip API
export function fetchTrips(): Promise<{ trips: TripListItem[] }> {
  return request('/trip');
}

export function fetchTripOverview(id: number): Promise<TripOverview> {
  return request(`/trip/${id}`);
}

export function fetchTripStops(id: number): Promise<{ trip: Trip; items: TripStop[] }> {
  return request(`/trip/${id}/stops`);
}

export function fetchTripExpenses(
  id: number,
): Promise<{ trip: Trip; items: TripExpense[]; summary: TripExpenseSummary }> {
  return request(`/trip/${id}/expenses`);
}

export function adminFetchTrips(): Promise<{ trips: TripListItem[] }> {
  return request('/admin/trip', {}, true);
}

export function adminFetchTrip(id: number): Promise<TripOverview> {
  return request(`/admin/trip/${id}`, {}, true);
}

export function adminCreateTrip(data: Partial<Trip> & { title: string }): Promise<Trip> {
  return request('/admin/trip', { method: 'POST', body: JSON.stringify(data) }, true);
}

export function adminUpdateTrip(id: number, data: Partial<Trip>): Promise<Trip> {
  return request(`/admin/trip/${id}`, { method: 'PUT', body: JSON.stringify(data) }, true);
}

export function adminDeleteTrip(id: number): Promise<{ success: boolean }> {
  return request(`/admin/trip/${id}`, { method: 'DELETE' }, true);
}

export function adminFetchTripStops(
  tripId: number,
): Promise<{ trip: Trip; items: TripStop[] }> {
  return request(`/admin/trip/${tripId}/stops`, {}, true);
}

export function adminCreateTripStop(
  tripId: number,
  data: Partial<TripStop>,
): Promise<TripStop> {
  return request(
    `/admin/trip/${tripId}/stops`,
    { method: 'POST', body: JSON.stringify(data) },
    true,
  );
}

export function adminUpdateTripStop(
  id: number,
  data: Partial<TripStop>,
): Promise<TripStop> {
  return request(`/admin/trip/stops/${id}`, { method: 'PUT', body: JSON.stringify(data) }, true);
}

export function adminDeleteTripStop(id: number): Promise<{ success: boolean }> {
  return request(`/admin/trip/stops/${id}`, { method: 'DELETE' }, true);
}

export function adminFetchTripExpenses(
  tripId: number,
): Promise<{ trip: Trip; items: TripExpense[]; summary: TripExpenseSummary }> {
  return request(`/admin/trip/${tripId}/expenses`, {}, true);
}

export function adminCreateTripExpense(
  tripId: number,
  data: Partial<TripExpense>,
): Promise<TripExpense> {
  return request(
    `/admin/trip/${tripId}/expenses`,
    { method: 'POST', body: JSON.stringify(data) },
    true,
  );
}

export function adminUpdateTripExpense(
  id: number,
  data: Partial<TripExpense>,
): Promise<TripExpense> {
  return request(
    `/admin/trip/expenses/${id}`,
    { method: 'PUT', body: JSON.stringify(data) },
    true,
  );
}

export function adminDeleteTripExpense(id: number): Promise<{ success: boolean }> {
  return request(`/admin/trip/expenses/${id}`, { method: 'DELETE' }, true);
}

export { ApiError };
