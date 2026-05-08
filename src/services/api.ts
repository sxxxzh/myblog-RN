import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, TODO_API_BASE_URL, AUTH_TOKEN_KEY } from '../constants';
import { Post, Comment, Message, AuthResponse, Tag, FileData, Todo, TodoComment } from '../types';

const cache = new Map<string, { expiry: number; data: any }>();
const nowMs = () => Date.now();
const ttlFor = (endpoint: string) => {
  if (endpoint.startsWith('/api/posts')) return 60000;
  if (endpoint.startsWith('/api/posts/') && endpoint.endsWith('/comments')) return 15000;
  if (endpoint.startsWith('/api/posts/') && endpoint.endsWith('/files')) return 60000;
  if (endpoint.startsWith('/api/posts/')) return 300000;
  if (endpoint.startsWith('/api/tags')) return 300000;
  if (endpoint.startsWith('/api/messages')) return 30000;
  return 60000;
};
const makeKey = (endpoint: string, token: string | null) => `${endpoint}|t=${token || ''}`;
const invalidatePrefix = (prefix: string) => {
  for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k);
};

const getHeaders = (token: string | null, isMultipart: boolean, hasBody: boolean) => {
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  
  if (!isMultipart && hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};

interface RequestOptions extends RequestInit {
  baseUrl?: string;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { baseUrl, ...fetchOptions } = options;
  const url = `${baseUrl || API_BASE_URL}${endpoint}`;
  const isMultipart = fetchOptions.body instanceof FormData;
  const hasBody = fetchOptions.body !== undefined && fetchOptions.body !== null;
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  const method = (fetchOptions.method || 'GET').toUpperCase();
  const key = makeKey(endpoint, token);
  
  if (method === 'GET') {
    const hit = cache.get(key);
    if (hit && hit.expiry > nowMs()) return hit.data as T;
  }
  
  const config = {
    ...fetchOptions,
    headers: {
      ...getHeaders(token, isMultipart, hasBody),
      ...fetchOptions.headers,
    },
  };

  const response = await fetch(url, config);
  
  if (response.status === 204) {
    return {} as T;
  }

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (e) {
    console.error('API Parse Error:', e, text);
    throw new Error(`Invalid JSON response: ${response.status} ${response.statusText}`);
  }
  
  if (!response.ok) {
    throw new Error(data.message || data.error || 'API Request Failed');
  }
  if (method === 'GET') {
    cache.set(key, { expiry: nowMs() + ttlFor(endpoint), data });
  }
  
  return data as T;
}

const normalizePost = (p: any): Post => {
  const toIso = (v: any) => typeof v === 'number' ? new Date(v * 1000).toISOString() : v;
  return {
    id: p.id,
    title: p.title,
    content: p.content,
    status: p.status,
    author_name: p.author_name,
    created_at: toIso(p.created_at),
    updated_at: toIso(p.updated_at),
    tags: Array.isArray(p.tags) ? p.tags : [],
  } as Post;
};

export const api = {
  auth: {
    login: (data: any) => request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    register: (data: any) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    verifyTurnstile: (token: string) =>
      request<{ success: boolean; message: string }>('/api/verify-turnstile', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
  },
  posts: {
    list: async (page = 1, limit = 10) => {
      const data = await request<any>(`/api/posts?page=${page}&limit=${limit}`);
      const items = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      const pagination = data?.pagination || {
        page,
        limit,
        total: items.length,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      };
      return { data: items.map(normalizePost), pagination };
    },
    get: async (id: string) => {
      const p = await request<any>(`/api/posts/${id}`);
      return normalizePost(p);
    },
    tags: (id: string) => request<Tag[]>(`/api/posts/${id}/tags`),
    getFiles: (id: string) => request<FileData[]>(`/api/posts/${id}/files`),
  },
  comments: {
    list: (postId: string) => request<Comment[]>(`/api/posts/${postId}/comments`),
    create: async (postId: string, content: string, parentId?: string) => {
      const body: any = { content };
      if (parentId) body.parent_id = parentId;
      const r = await request<{success: boolean, commentId: string}>(`/api/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify(body)
      });
      invalidatePrefix(`/api/posts/${postId}/comments`);
      return r;
    },
    delete: async (id: string) => {
      const r = await request<{ success: boolean }>(`/api/comments/${id}`, { method: 'DELETE' });
      invalidatePrefix(`/api/posts/`);
      return r;
    },
  }
  ,messages: {
    list: async (page = 1, limit = 10) => {
      const data = await request<any>(`/api/messages?page=${page}&limit=${limit}`)
      const items = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []
      const pagination = data?.pagination || {
        page,
        limit,
        total: items.length,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      }
      return { data: items as Message[], pagination }
    },
    create: async (data: FormData) => {
      const r = await request<{ success: boolean; data: Message }>('/api/messages', {
        method: 'POST',
        body: data,
      })
      invalidatePrefix('/api/messages')
      return r
    },
    delete: async (id: string) => {
      const r = await request<{ success: boolean }>(`/api/messages/${id}`, { method: 'DELETE' })
      invalidatePrefix('/api/messages')
      return r
    },
  },
  todos: {
    list: async (params: { page?: number; limit?: number; status?: string; priority?: string; search?: string } = {}) => {
      const qs = new URLSearchParams();
      if (params.page) qs.append('page', String(params.page));
      if (params.limit) qs.append('limit', String(params.limit));
      if (params.status) qs.append('status', params.status);
      if (params.priority) qs.append('priority', params.priority);
      if (params.search) qs.append('search', params.search);
      return request<{ success: boolean; data: Todo[]; pagination: any }>(`/api/todos?${qs.toString()}`, { baseUrl: TODO_API_BASE_URL });
    },
    get: (id: number | string) => request<{ success: boolean; data: Todo }>(`/api/todos/${id}`, { baseUrl: TODO_API_BASE_URL }),
    getComments: (id: number | string) => request<{ success: boolean; data: TodoComment[] }>(`/api/todos/${id}/comments`, { baseUrl: TODO_API_BASE_URL }),
    addComment: (id: number | string, content: string, parentId?: number) => {
      return request<any>(`/api/todos/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content, parent_id: parentId }),
        baseUrl: TODO_API_BASE_URL,
      });
    },
    deleteComment: (id: number | string) => request<any>(`/api/comments/${id}`, { method: 'DELETE', baseUrl: TODO_API_BASE_URL }),
  },
  tags: {
    list: async () => {
      const data = await request<any>('/api/tags')
      if (Array.isArray(data)) return data as Tag[]
      if (Array.isArray(data?.data)) return data.data as Tag[]
      if (Array.isArray(data?.tags)) return data.tags as Tag[]
      if (Array.isArray(data?.data?.data)) return data.data.data as Tag[]
      if (Array.isArray(data?.data?.tags)) return data.data.tags as Tag[]
      return []
    },
    posts: async (id: string, page = 1, limit = 10) => {
      const data = await request<any>(`/api/tags/${id}/posts?page=${page}&limit=${limit}`);
      const items = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      const pagination = data?.pagination || {
        page,
        limit,
        total: items.length,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      };
      return { data: items.map(normalizePost), pagination };
    },
  },
  files: {
    download: async (fileId: string): Promise<ArrayBuffer> => {
      const url = `${API_BASE_URL}/api/files/${fileId}`
      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
      const headers = getHeaders(token, false, false)
      const res = await fetch(url, { headers })
      if (!res.ok) throw new Error('Download failed')
      return await res.arrayBuffer()
    },
  },
};
