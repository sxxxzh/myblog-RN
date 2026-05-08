import AsyncStorage from '@react-native-async-storage/async-storage'
import type { ChatChannel, ChatMessage } from './chatTypes'

const keyFor = (channel: ChatChannel, targetUserId?: string | null) => {
  if (channel === 'private' && targetUserId) return `chat_messages_private_${targetUserId}`
  return 'chat_messages_public'
}

export const chatStorage = {
  async loadMessages(channel: ChatChannel, targetUserId?: string | null): Promise<ChatMessage[]> {
    try {
      const raw = await AsyncStorage.getItem(keyFor(channel, targetUserId))
      if (!raw) return []
      const arr = JSON.parse(raw)
      return Array.isArray(arr) ? (arr as ChatMessage[]) : []
    } catch {
      return []
    }
  },
  async saveMessages(channel: ChatChannel, targetUserId: string | null | undefined, messages: ChatMessage[]): Promise<void> {
    try {
      const uniq: ChatMessage[] = []
      const ids = new Set<string>()
      for (const m of messages) {
        const id = String(m?.id || '')
        if (!id || ids.has(id)) continue
        ids.add(id)
        uniq.push(m)
      }
      const out = uniq.slice(-50).map((m) => ({
        id: m.id,
        content: m.content,
        channel: m.channel,
        senderId: m.senderId,
        senderName: m.senderName,
        senderRole: m.senderRole,
        targetUserId: m.targetUserId,
        targetUserName: m.targetUserName,
        timestamp: m.timestamp,
        messageType: m.messageType || 'text',
      }))
      await AsyncStorage.setItem(keyFor(channel, targetUserId), JSON.stringify(out))
    } catch {
    }
  },
}

