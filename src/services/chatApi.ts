import AsyncStorage from '@react-native-async-storage/async-storage'
import { AUTH_TOKEN_KEY, CHAT_API_BASE_URL } from '../constants'
import type { ChatApiResult, ChatChannel } from './chatTypes'

type RequestOptions = RequestInit & { baseUrl?: string }

const chatRequest = async <T>(endpoint: string, options: RequestOptions = {}): Promise<T> => {
  const baseUrl = options.baseUrl || CHAT_API_BASE_URL
  const url = `${baseUrl}${endpoint}`
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
  const hasBody = options.body !== undefined && options.body !== null
  const isMultipart = options.body instanceof FormData
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  if (hasBody && !isMultipart) headers['Content-Type'] = 'application/json'

  const resp = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as any),
    },
  })

  const text = await resp.text()
  let data: any = {}
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`Invalid JSON response: ${resp.status} ${resp.statusText}`)
  }
  if (!resp.ok) throw new Error(data?.message || data?.error || 'API Request Failed')
  return data as T
}

export const chatApi = {
  verify: async () => {
    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
    return chatRequest<ChatApiResult<any>>('/api/auth/verify', { method: 'POST', body: JSON.stringify({ token }) })
  },
  systemStats: () => chatRequest<ChatApiResult<any>>('/api/system/stats'),
  contacts: (limit = 50, offset = 0) =>
    chatRequest<ChatApiResult<any>>(`/api/users/contacts?limit=${limit}&offset=${offset}`),
  unreadCount: () => chatRequest<ChatApiResult<any>>('/api/messages/unread-count'),
  onlineUsers: () => chatRequest<ChatApiResult<any>>('/api/users/online'),
  history: (params: { channel: ChatChannel; limit: number; offset: number; targetUserId?: string | null }) => {
    const { channel, limit, offset, targetUserId } = params
    let url = `/api/messages/history?channel=${channel}&limit=${limit}&offset=${offset}`
    if (channel === 'private' && targetUserId) url += `&targetUserId=${encodeURIComponent(targetUserId)}`
    return chatRequest<ChatApiResult<any>>(url)
  },
  sync: (params: { afterCursor: number; limit?: number; channel?: ChatChannel; targetUserId?: string | null }) => {
    const { afterCursor, limit = 200, channel, targetUserId } = params
    let url = `/api/messages/sync?afterCursor=${encodeURIComponent(String(afterCursor || 0))}&limit=${encodeURIComponent(String(limit))}`
    if (channel) url += `&channel=${encodeURIComponent(channel)}`
    if (channel === 'private' && targetUserId) url += `&targetUserId=${encodeURIComponent(targetUserId)}`
    return chatRequest<ChatApiResult<any>>(url)
  },
  markConversationRead: (peerId: string) =>
    chatRequest<ChatApiResult<any>>('/api/messages/read-conversation', {
      method: 'POST',
      body: JSON.stringify({ peerId }),
    }),
}
