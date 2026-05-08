import AsyncStorage from '@react-native-async-storage/async-storage'
import { AUTH_TOKEN_KEY, CHAT_WS_URL } from '../constants'

type Status = { connected: boolean; text: string }
type Handler<T> = (payload: T) => void

type Events = {
  status: Status
  message: any
}

class Emitter {
  private listeners: { [K in keyof Events]?: Set<Handler<any>> } = {}

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>) {
    if (!this.listeners[event]) this.listeners[event] = new Set()
    this.listeners[event]!.add(handler)
    return () => this.off(event, handler)
  }

  off<K extends keyof Events>(event: K, handler: Handler<Events[K]>) {
    this.listeners[event]?.delete(handler)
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

class ChatSocket {
  private ws: WebSocket | null = null
  private emitter = new Emitter()
  private connecting = false
  private heartbeatTimer: any = null
  private reconnectTimer: any = null
  private backoffMs = 2000
  private attempts = 0
  private lastStatus: Status = { connected: false, text: '未连接' }

  onStatus(handler: Handler<Status>) {
    handler(this.lastStatus)
    return this.emitter.on('status', handler)
  }

  onMessage(handler: Handler<any>) {
    return this.emitter.on('message', handler)
  }

  private setStatus(next: Status) {
    this.lastStatus = next
    this.emitter.emit('status', next)
  }

  private startHeartbeat() {
    this.stopHeartbeat()
    this.heartbeatTimer = setInterval(() => {
      const ws = this.ws
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: 'ping' }))
        } catch {
        }
      }
    }, 25000)
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private scheduleReconnect() {
    const ws = this.ws
    if (ws && ws.readyState === WebSocket.OPEN) return
    if (this.connecting) return
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.attempts += 1
    if (this.attempts > 10) {
      this.setStatus({ connected: false, text: '连接不稳定' })
      return
    }
    this.reconnectTimer = setTimeout(() => {
      this.connect(true).catch(() => {})
      this.backoffMs = Math.min(this.backoffMs * 2, 15000)
    }, this.backoffMs)
  }

  async connect(force = false) {
    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
    if (!token) {
      this.setStatus({ connected: false, text: '未登录' })
      return
    }

    const existing = this.ws
    if (!force && existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      return
    }

    if (existing && existing.readyState !== WebSocket.CLOSED) {
      try {
        existing.close()
      } catch {
      }
    }

    try {
      this.connecting = true
      this.setStatus({ connected: false, text: '连接中…' })
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer)
        this.reconnectTimer = null
      }
      this.backoffMs = 2000

      const ws = new WebSocket(`${CHAT_WS_URL}?token=${encodeURIComponent(token)}`)
      this.ws = ws

      ws.onopen = () => {
        this.connecting = false
        this.attempts = 0
        this.startHeartbeat()
        this.setStatus({ connected: true, text: '已连接' })
      }

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String((event as any)?.data ?? ''))
          if (parsed && parsed.type) this.emitter.emit('message', parsed)
        } catch {
        }
      }

      ws.onclose = () => {
        this.connecting = false
        this.stopHeartbeat()
        this.setStatus({ connected: false, text: '已断开' })
        this.scheduleReconnect()
      }

      ws.onerror = () => {
        this.connecting = false
      }
    } catch {
      this.connecting = false
      this.setStatus({ connected: false, text: '连接失败' })
      this.scheduleReconnect()
    }
  }

  disconnect() {
    this.stopHeartbeat()
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws && this.ws.readyState !== WebSocket.CLOSED) {
      try {
        this.ws.close()
      } catch {
      }
    }
    this.ws = null
    this.setStatus({ connected: false, text: '已断开' })
  }

  send(payload: any) {
    const ws = this.ws
    if (!ws || ws.readyState !== WebSocket.OPEN) return false
    try {
      ws.send(JSON.stringify(payload))
      return true
    } catch {
      return false
    }
  }
}

export const chatSocket = new ChatSocket()
