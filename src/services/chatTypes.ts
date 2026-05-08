export type ChatChannel = 'public' | 'private'

export type ChatUser = {
  id: string
  name: string
  role?: string
}

export type ChatMessageType = 'text' | 'image' | 'video' | 'file'

export type ChatMessage = {
  id: string
  cursor?: string | number | null
  content: string
  channel: ChatChannel
  senderId: string
  senderName: string
  senderRole?: string
  targetUserId?: string | null
  targetUserName?: string | null
  timestamp: string | number
  messageType?: ChatMessageType
  clientStatus?: 'sending' | 'sent' | 'failed'
}

export type ConversationItem = {
  id: string
  name: string
  lastMessage: string
  lastTime: string
  timestamp: number
  isOnline: boolean
  unreadCount: number
}

export type ChatApiResult<T> = {
  success: boolean
  message?: string
  data?: T
  public_last_message?: any
}
