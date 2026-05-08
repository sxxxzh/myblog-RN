import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AUTH_TOKEN_KEY } from '../constants'
import { chatApi } from './chatApi'
import { chatSocket } from './chatSocket'
import { inAppToast } from './inAppToast'
import type { ChatMessage, ChatUser } from './chatTypes'

type ActiveConversation = { channel: 'public' | 'private'; targetUserId?: string | null } | null

type Listener<T> = (payload: T) => void

type Events = {
  message: ChatMessage
  status: { connected: boolean; text: string }
  online: ChatUser[]
}

class Bus {
  private listeners: { [K in keyof Events]?: Set<Listener<any>> } = {}

  on<K extends keyof Events>(event: K, handler: Listener<Events[K]>) {
    if (!this.listeners[event]) this.listeners[event] = new Set()
    this.listeners[event]!.add(handler)
    return () => this.listeners[event]!.delete(handler as any)
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]) {
    this.listeners[event]?.forEach((h) => {
      try {
        h(payload)
      } catch {
      }
    })
  }
}

const normalizeIncoming = (raw: any): ChatMessage => {
  return {
    id: String(raw?.id || raw?.message_id || Date.now()),
    cursor: raw?.cursor ?? raw?.id ?? null,
    content: String(raw?.content || raw?.text || ''),
    channel: raw?.channel === 'private' ? 'private' : 'public',
    senderId: String(raw?.senderId || raw?.sender_id || raw?.user_id || ''),
    senderName: String(raw?.senderName || raw?.sender_name || ''),
    senderRole: raw?.senderRole || raw?.sender_role || undefined,
    targetUserId: raw?.targetUserId || raw?.target_user_id || null,
    targetUserName: raw?.targetUserName || raw?.target_user_name || null,
    timestamp: raw?.timestamp || raw?.created_at || Date.now(),
    messageType: (raw?.messageType || raw?.message_type || 'text').toLowerCase(),
  }
}

const safeCursor = (m: any): number => {
  const c = m?.cursor ?? m?.id
  const n = Number(c)
  return Number.isFinite(n) ? n : 0
}

const previewText = (m: ChatMessage) => {
  const t = String(m.messageType || 'text').toLowerCase()
  if (t === 'image') return '图片'
  if (t === 'video') return '视频'
  const s = String(m.content || '').trim()
  return s.length > 80 ? s.slice(0, 80) + '…' : s
}

class ChatMessageCenter {
  private bus = new Bus()
  private started = false
  private appStateSub: any = null
  private wsOffStatus: any = null
  private wsOffMsg: any = null
  private currentUserId: string | null = null
  private lastCursor = 0
  private activeConversation: ActiveConversation = null
  private syncing = false
  private lastNotifyAt = 0

  setUser(user: { id?: string } | null) {
    const nextId = user?.id ? String(user.id) : null
    if (this.currentUserId === nextId) return
    this.currentUserId = nextId
    this.lastCursor = 0
    if (this.started) {
      if (this.currentUserId) this.loadCursor().then(() => this.sync('user-change')).catch(() => {})
    }
  }

  setActiveConversation(next: ActiveConversation) {
    this.activeConversation = next
  }

  onMessage(handler: Listener<ChatMessage>) {
    return this.bus.on('message', handler)
  }

  onStatus(handler: Listener<{ connected: boolean; text: string }>) {
    return this.bus.on('status', handler)
  }

  onOnline(handler: Listener<ChatUser[]>) {
    return this.bus.on('online', handler)
  }

  private cursorKey() {
    return this.currentUserId ? `chat_last_cursor_${this.currentUserId}` : 'chat_last_cursor'
  }

  private async loadCursor() {
    try {
      const raw = await AsyncStorage.getItem(this.cursorKey())
      const n = Number(raw)
      this.lastCursor = Number.isFinite(n) ? n : 0
    } catch {
      this.lastCursor = 0
    }
  }

  private async saveCursor(next: number) {
    if (!Number.isFinite(next) || next <= 0) return
    this.lastCursor = Math.max(this.lastCursor, next)
    try {
      await AsyncStorage.setItem(this.cursorKey(), String(this.lastCursor))
    } catch {
    }
  }

  private shouldNotify(msg: ChatMessage) {
    const a = this.activeConversation
    if (!a) return true
    if (a.channel !== msg.channel) return true
    if (msg.channel === 'public') return false
    const peer = this.getPeerId(msg)
    return peer ? peer !== String(a.targetUserId || '') : true
  }

  private getPeerId(msg: ChatMessage) {
    const me = this.currentUserId
    if (!me) return null
    if (msg.channel !== 'private') return null
    if (msg.senderId === me) return msg.targetUserId ? String(msg.targetUserId) : null
    return msg.senderId
  }

  private notifyInApp(msg: ChatMessage) {
    const now = Date.now()
    if (now - this.lastNotifyAt < 900) return
    this.lastNotifyAt = now

    if (msg.senderId === this.currentUserId) return

    const routeParams =
      msg.channel === 'public'
        ? { channel: 'public' }
        : { channel: 'private', targetUserId: this.getPeerId(msg), targetUserName: msg.senderName }

    inAppToast.show({
      title: msg.channel === 'public' ? `公聊 · ${msg.senderName || '新消息'}` : msg.senderName || '新消息',
      message: previewText(msg),
      routeName: 'ChatRoom',
      params: routeParams,
    })
  }

  private handleIncomingMessage(raw: any) {
    const msg = normalizeIncoming(raw)
    const c = safeCursor(msg)
    if (c > 0) this.saveCursor(c).catch(() => {})
    this.bus.emit('message', msg)
    if (this.shouldNotify(msg)) this.notifyInApp(msg)
  }

  async sync(reason: 'resume' | 'user-change' | 'manual' | 'ws-open' = 'manual') {
    if (!this.currentUserId) return
    if (this.syncing) return
    this.syncing = true
    try {
      const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
      if (!token) return
      const res: any = await chatApi.sync({ afterCursor: this.lastCursor, limit: 200 })
      if (res?.success && Array.isArray(res.data)) {
        for (const raw of res.data) {
          this.handleIncomingMessage(raw)
        }
        const next = Number(res?.nextCursor)
        if (Number.isFinite(next) && next > 0) await this.saveCursor(next)
      }
    } catch {
    } finally {
      this.syncing = false
    }
  }

  start() {
    if (this.started) return
    this.started = true

    this.wsOffStatus = chatSocket.onStatus((s) => {
      this.bus.emit('status', s)
      if (s.connected) {
        this.sync('ws-open').catch(() => {})
      }
    })

    this.wsOffMsg = chatSocket.onMessage((m) => {
      const type = m?.type
      const data = m?.data
      if (type === 'welcome' && Array.isArray(data?.onlineUsers)) {
        const list = data.onlineUsers.map((u: any) => ({ id: String(u.id), name: String(u.name), role: u.role }))
        this.bus.emit('online', list)
      }
      if (type === 'user:online' && data?.id) {
        this.bus.emit('online', [])
      }
      if (type === 'user:offline') {
        this.bus.emit('online', [])
      }
      if (type === 'message:new') {
        this.handleIncomingMessage(data)
      }
    })

    this.appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        this.loadCursor().then(() => this.sync('resume')).catch(() => {})
        chatSocket.connect(false).catch(() => {})
      }
    })

    this.loadCursor().then(() => this.sync('manual')).catch(() => {})
    chatSocket.connect(false).catch(() => {})
  }

  stop() {
    if (!this.started) return
    this.started = false
    try {
      this.wsOffStatus?.()
    } catch {
    }
    try {
      this.wsOffMsg?.()
    } catch {
    }
    try {
      this.appStateSub?.remove?.()
    } catch {
    }
    this.wsOffStatus = null
    this.wsOffMsg = null
    this.appStateSub = null
  }
}

export const chatMessageCenter = new ChatMessageCenter()

