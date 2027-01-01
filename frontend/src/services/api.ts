import type {
  AnalysisRecord,
  DashboardStatistics,
  HealthStatus,
  MediaType,
  TokenResponse,
  User,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_STORAGE_KEY = 'verifyx_access_token';
const USER_STORAGE_KEY = 'verifyx_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: User): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearAuthSession();
  }

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const payload = await res.json();
      message = payload.detail || payload.message || message;
    } catch {
      // ignore non-json body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthStatus>('/api/health'),

  register: (payload: {
    username: string;
    email: string;
    full_name: string;
    organization: string;
    role: string;
    password: string;
  }) =>
    request<TokenResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    request<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ status: string }>('/api/auth/logout', { method: 'POST' }),

  me: () => request<User>('/api/auth/me'),

  getDashboardStats: () => request<DashboardStatistics>('/api/dashboard/statistics'),

  getHistory: (params?: {
    search?: string;
    media_type?: string;
    final_status?: string;
    sort_by?: string;
    sort_order?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.media_type) query.set('media_type', params.media_type);
    if (params?.final_status) query.set('final_status', params.final_status);
    if (params?.sort_by) query.set('sort_by', params.sort_by);
    if (params?.sort_order) query.set('sort_order', params.sort_order);
    const qs = query.toString();
    return request<{ total: number; items: AnalysisRecord[] }>(
      `/api/analysis/history${qs ? `?${qs}` : ''}`
    );
  },

  getAnalysis: (id: string) => request<AnalysisRecord>(`/api/analysis/${id}`),

  deleteAnalysis: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/analysis/${id}`, {
      method: 'DELETE',
    }),

  analyzeMedia: (
    mediaType: MediaType,
    file: File,
    referenceSha256?: string
  ): Promise<AnalysisRecord> => {
    const endpointMap: Record<MediaType, string> = {
      image: '/api/analyze/image',
      video: '/api/analyze/video',
      audio: '/api/analyze/audio',
      document: '/api/verify/document',
    };
    const formData = new FormData();
    formData.append('file', file);
    if (referenceSha256?.trim()) {
      formData.append('reference_sha256', referenceSha256.trim());
    }
    return request<AnalysisRecord>(endpointMap[mediaType], {
      method: 'POST',
      body: formData,
    });
  },

  downloadPdfReport: async (id: string): Promise<void> => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/report/${id}?format=pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      let msg = `Report download failed (${res.status})`;
      try {
        const d = await res.json();
        msg = d.detail || msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VerifyX_Report_${id}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  downloadEvidenceBundle: async (id: string): Promise<void> => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/report/${id}?format=bundle`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error(`Evidence bundle export failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VerifyX_Bundle_${id}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  getAuditLogs: (limit = 100) =>
    request<{
      total: number;
      items: Array<{
        id: number;
        user_id: string;
        action: string;
        target_id: string | null;
        summary: string;
        created_at: string;
      }>;
    }>(`/api/audit-logs?limit=${limit}`),
};
