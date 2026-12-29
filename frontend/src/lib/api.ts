const BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? '';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers as Record<string, string> ?? {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !path.startsWith('/auth/login')) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    throw new Error('Unauthenticated');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as T;

  return res.json();
}

// Multipart upload (for file attachments)
async function upload<T>(path: string, formData: FormData): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}/api${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    throw new Error('Unauthenticated');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ user: unknown; token?: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    me: () => request<unknown>('/auth/me'),
    logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  },

  // ── Tickets ─────────────────────────────────────────────────────────────────
  tickets: {
    list: (params: Record<string, string> = {}) => {
      const q = new URLSearchParams(params).toString();
      return request<unknown>(`/tickets${q ? `?${q}` : ''}`);
    },
    get: (id: number) => request<unknown>(`/tickets/${id}`),
    create: (data: Record<string, unknown>) =>
      request<unknown>('/tickets', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: Record<string, unknown>) =>
      request<unknown>(`/tickets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    assign: (id: number, agentId: number) =>
      request<unknown>(`/tickets/${id}/assign`, { method: 'POST', body: JSON.stringify({ agent_id: agentId }) }),
    changeStatus: (id: number, status: string) =>
      request<unknown>(`/tickets/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
    delete: (id: number) => request<unknown>(`/tickets/${id}`, { method: 'DELETE' }),
  },

  // ── Messages ────────────────────────────────────────────────────────────────
  messages: {
    list: (ticketId: number, afterId?: number) =>
      request<unknown>(`/tickets/${ticketId}/messages${afterId ? `?after=${afterId}` : ''}`),
    send: (ticketId: number, body: string, isInternal: boolean) =>
      request<unknown>(`/tickets/${ticketId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body, is_internal: isInternal }),
      }),
  },

  // ── Attachments ─────────────────────────────────────────────────────────────
  attachments: {
    upload: (ticketId: number, files: File[]) => {
      const fd = new FormData();
      files.forEach((f) => fd.append('files[]', f));
      return upload<unknown>(`/tickets/${ticketId}/attachments`, fd);
    },
    delete: (ticketId: number, attachmentId: number) =>
      request<unknown>(`/tickets/${ticketId}/attachments/${attachmentId}`, { method: 'DELETE' }),
  },

  // ── Notifications ────────────────────────────────────────────────────────────
  notifications: {
    list: () => request<unknown>('/notifications'),
    markRead: (id: number) => request<unknown>(`/notifications/${id}/read`, { method: 'POST' }),
    markAllRead: () => request<unknown>('/notifications/read-all', { method: 'POST' }),
  },

  // ── Admin ────────────────────────────────────────────────────────────────────
  admin: {
    categories: {
      list: () => request<unknown>('/admin/categories'),
    },
    users: {
      list: (params: Record<string, string> = {}) => {
        const q = new URLSearchParams(params).toString();
        return request<unknown>(`/admin/users${q ? `?${q}` : ''}`);
      },
    },
    reports: {
      summary: () => request<unknown>('/admin/reports/summary'),
    },
  },
};
