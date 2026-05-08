import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useAuth, useTheme } from '../context'
import { Screen } from '../components/Themed'
import { ScreenTransition } from '../components/ScreenTransition'
import { SkeletonBlock } from '../components/SkeletonBlock'
import { chatApi } from '../services/chatApi'
import { chatSocket } from '../services/chatSocket'
import { chatStorage } from '../services/chatStorage'
import { chatMessageCenter } from '../services/chatMessageCenter'
import type { ChatMessage, ChatMessageType, ChatUser } from '../services/chatTypes'
import { API_BASE_URL, AUTH_TOKEN_KEY } from '../constants'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { PrimaryButton, SecondaryButton } from '../components/Controls'
import { ensureAndroidPermission, pickPhotoPermission } from '../util/permissions'
import { compressImageForUpload, type UploadableImage } from '../util'
import { ShieldCheck, Users } from 'lucide-react-native'

type RouteParams = {
  channel: 'public' | 'private'
  targetUserId?: string
  targetUserName?: string
}

const isImageUrl = (url: string) => {
  const u = String(url || '').toLowerCase()
  if (!u) return false
  const exts = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg']
  return exts.some((e) => u.includes(e)) || u.includes('/api/files/')
}

const isVideoUrl = (url: string) => {
  const u = String(url || '').toLowerCase()
  if (!u) return false
  const exts = ['.mp4', '.webm', '.ogg', '.mov', '.avi', '.mkv']
  return exts.some((e) => u.includes(e))
}

const normalizeMessage = (raw: any, currentUser?: { id?: string; name?: string }, fallbackTargetName?: string): ChatMessage => {
  const msg: ChatMessage = {
    id: String(raw?.id || raw?.message_id || Date.now()),
    content: String(raw?.content || raw?.text || ''),
    channel: raw?.channel === 'private' ? 'private' : 'public',
    senderId: String(raw?.sender_id || raw?.senderId || raw?.user_id || ''),
    senderName: String(raw?.sender_name || raw?.senderName || ''),
    senderRole: raw?.sender_role || raw?.senderRole || undefined,
    targetUserId: raw?.target_user_id || raw?.targetUserId || null,
    targetUserName: raw?.target_user_name || raw?.targetUserName || null,
    timestamp: raw?.timestamp || raw?.created_at || Date.now(),
    messageType: (raw?.message_type || raw?.messageType || 'text').toLowerCase(),
  }

  if (msg.channel === 'private' && msg.targetUserId && !msg.targetUserName) {
    if (msg.targetUserId === currentUser?.id) {
      msg.targetUserName = currentUser?.name || '未知用户'
    } else if (msg.senderId === currentUser?.id) {
      msg.targetUserName = fallbackTargetName || msg.targetUserName || '未知用户'
    }
  }

  return msg
}

const keyForPendingText = (channel: string, targetUserId: string | null | undefined, content: string) => {
  return `${channel}|${targetUserId || ''}|${content}`
}

const pickOneImage = async (): Promise<UploadableImage | null> => {
  const ok = await ensureAndroidPermission(pickPhotoPermission())
  if (!ok) return null
  const picker = require('react-native-image-picker')
  const res = await new Promise<any>((resolve) => {
    picker.launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 }, (r: any) => resolve(r))
  })
  if (res?.didCancel) return null
  if (res?.errorCode) {
    Alert.alert('选择图片失败', res.errorMessage || res.errorCode)
    return null
  }
  const asset = res?.assets?.[0]
  if (!asset?.uri) return null
  return { uri: asset.uri, name: asset.fileName || `image_${Date.now()}.jpg`, type: asset.type || 'image/jpeg' }
}

const ChatRoomScreen = () => {
  const { theme } = useTheme()
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { user } = useAuth()
  const params = (route.params || {}) as RouteParams
  const channel = params.channel
  const targetUserId = params.targetUserId || null
  const [targetUserName, setTargetUserName] = useState(params.targetUserName || '')

  const [statusText, setStatusText] = useState('连接中…')
  const [connected, setConnected] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)
  const limit = 20

  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const [viewerUrl, setViewerUrl] = useState('')
  const [onlineUsers, setOnlineUsers] = useState<ChatUser[]>([])
  const [onlinePanel, setOnlinePanel] = useState(false)
  const [typingNames, setTypingNames] = useState<string[]>([])
  const typingTimers = useRef<Map<string, any>>(new Map())
  const typingLocal = useRef<{ active: boolean; timeout: any }>()

  const pendingByUrl = useRef<Map<string, string>>(new Map())
  const pendingByTextKey = useRef<Map<string, string>>(new Map())

  const listRef = useRef<FlatList<ChatMessage>>(null)

  const styles = useMemo(
    () =>
      StyleSheet.create({
        topBar: {
          marginTop: 0,
          paddingVertical: 10,
          backgroundColor: theme.tokens.colors.card,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        topBarRow: {
          paddingHorizontal: theme.tokens.spacing.screen,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        },
        back: { color: theme.tokens.colors.text, fontWeight: '900', fontSize: 18 },
        headerMid: { flex: 1 },
        title: { color: theme.tokens.colors.text, fontWeight: '900', fontSize: 16 },
        statusRow: { marginTop: 2, flexDirection: 'row', alignItems: 'center', gap: 6 },
        dot: {
          width: 10,
          height: 10,
          borderRadius: 999,
          backgroundColor: theme.tokens.colors.textMuted,
          borderWidth: 2,
          borderColor: theme.tokens.colors.card,
        },
        dotOn: { backgroundColor: '#22c55e' },
        statusText: { color: theme.tokens.colors.textMuted, fontSize: 12 },
        iconBtn: {
          padding: 10,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        list: { flexGrow: 1, padding: theme.tokens.spacing.screen, paddingBottom: 110, gap: 10 },
        bubbleWrap: { maxWidth: '84%', gap: 4 },
        bubbleWrapOwn: { alignSelf: 'flex-end', alignItems: 'flex-end' },
        bubbleWrapOther: { alignSelf: 'flex-start' },
        bubbleHead: { color: theme.tokens.colors.textMuted, fontSize: 12 },
        bubble: {
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: theme.tokens.radii.lg,
          backgroundColor: theme.tokens.colors.card,
        },
        bubbleOwn: { backgroundColor: theme.tokens.colors.accent, borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.accent },
        bubbleText: { color: theme.tokens.colors.text, lineHeight: 20 },
        bubbleTextOwn: { color: '#fff' },
        imageBox: {
          width: 220,
          height: 160,
          borderRadius: theme.tokens.radii.lg,
          overflow: 'hidden',
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.background,
        },
        image: { width: '100%', height: '100%' },
        imageSkeleton: { position: 'absolute', inset: 0 },
        inputBar: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: theme.tokens.spacing.screen,
          paddingTop: 8,
          paddingBottom: 10,
          backgroundColor: theme.tokens.colors.card,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        typing: { minHeight: 18, color: theme.tokens.colors.textMuted, fontSize: 12, fontStyle: 'italic' },
        inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
        attachBtn: {
          width: 44,
          height: 44,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        input: {
          flex: 1,
          minHeight: 44,
          maxHeight: 110,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          paddingHorizontal: 12,
          paddingVertical: 10,
          backgroundColor: theme.tokens.colors.surface,
          color: theme.tokens.colors.text,
        },
        panelBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
        panel: {
          backgroundColor: theme.tokens.colors.card,
          borderTopLeftRadius: theme.tokens.radii.xl,
          borderTopRightRadius: theme.tokens.radii.xl,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          padding: 14,
          maxHeight: '70%',
        },
        panelTitle: { color: theme.tokens.colors.text, fontWeight: '900', fontSize: 16, marginBottom: 10 },
        userRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
        userAvatar: {
          width: 40,
          height: 40,
          borderRadius: 999,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        userName: { color: theme.tokens.colors.text, fontWeight: '900' },
        userRole: { color: theme.tokens.colors.textMuted, fontSize: 12 },
      }),
    [theme],
  )

  const titleText = channel === 'public' ? '墨香茶室' : targetUserName || '私聊'

  const updateTypingIndicator = (users: ChatUser[], typingIds: Set<string>) => {
    const names = Array.from(typingIds)
      .map((id) => users.find((u) => u.id === id)?.name)
      .filter(Boolean) as string[]
    setTypingNames(names)
  }

  const typingIdsRef = useRef<Set<string>>(new Set())

  const sendTyping = (isTyping: boolean) => {
    if (!connected) return
    chatSocket.send({
      type: isTyping ? 'typing:start' : 'typing:stop',
      data: { channel, targetUserId: channel === 'private' ? targetUserId : null },
    })
  }

  const onDraftChange = (text: string) => {
    setDraft(text)
    if (!connected) return

    const has = Boolean(text.trim())
    const state = typingLocal.current || { active: false, timeout: null }
    typingLocal.current = state

    if (has) {
      if (!state.active) {
        sendTyping(true)
        state.active = true
      }
      if (state.timeout) clearTimeout(state.timeout)
      state.timeout = setTimeout(() => {
        sendTyping(false)
        state.active = false
      }, 1000)
    } else if (state.active) {
      if (state.timeout) clearTimeout(state.timeout)
      sendTyping(false)
      state.active = false
    }
  }

  const addOrReplaceMessage = (incoming: ChatMessage) => {
    setMessages((prev) => {
      const exists = prev.some((m) => m.id === incoming.id)
      if (exists) return prev

      const urlMatch = pendingByUrl.current.get(incoming.content)
      if (urlMatch) {
        pendingByUrl.current.delete(incoming.content)
        return prev.map((m) => (m.id === urlMatch ? { ...incoming, clientStatus: 'sent' } : m))
      }

      const currentId = user?.id || ''
      if (incoming.senderId === currentId) {
        const key = keyForPendingText(incoming.channel, incoming.targetUserId || null, incoming.content)
        const pendingId = pendingByTextKey.current.get(key)
        if (pendingId) {
          pendingByTextKey.current.delete(key)
          return prev.map((m) => (m.id === pendingId ? { ...incoming, clientStatus: 'sent' } : m))
        }
      }

      return prev.concat({ ...incoming, clientStatus: 'sent' })
    })
  }

  const shouldShow = (m: ChatMessage) => {
    if (m.channel === 'public' && channel === 'public') return true
    if (m.channel === 'private' && channel === 'private') {
      const me = user?.id
      if (!me) return false
      const isSender = m.senderId === me
      const isRecipient = m.targetUserId === me
      if (!isSender && !isRecipient) return false
      if (targetUserId && isSender) return String(m.targetUserId || '') === targetUserId
      if (targetUserId && !isSender) return m.senderId === targetUserId
      return true
    }
    return false
  }

  const loadCachedThenCloud = async () => {
    if (!user) return
    setLoading(true)
    try {
      const cached = await chatStorage.loadMessages(channel, targetUserId)
      if (cached.length) setMessages(cached)

      const res = await chatApi.history({ channel, limit, offset: 0, targetUserId })
      if (res?.success && Array.isArray(res.data)) {
        const apiMessages = res.data.map((x: any) => normalizeMessage(x, user, targetUserName))
        const merged: ChatMessage[] = []
        const ids = new Set<string>()
        ;[...cached, ...apiMessages].forEach((m) => {
          if (!m?.id) return
          const id = String(m.id)
          if (ids.has(id)) return
          ids.add(id)
          merged.push(m)
        })
        merged.sort((a, b) => new Date(a.timestamp as any).getTime() - new Date(b.timestamp as any).getTime())
        setMessages(merged)
        await chatStorage.saveMessages(channel, targetUserId, merged)
        setOffset(0)
        setHasMore(apiMessages.length >= limit)
      }
    } catch (e: any) {
      Alert.alert('加载失败', e?.message || '无法加载历史消息')
    } finally {
      setLoading(false)
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: false }))
    }
  }

  const loadMore = async () => {
    if (loading || loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const nextOffset = offset + limit
      const res = await chatApi.history({ channel, limit, offset: nextOffset, targetUserId })
      if (res?.success && Array.isArray(res.data) && res.data.length) {
        const older = res.data.map((x: any) => normalizeMessage(x, user || undefined, targetUserName))
        setMessages((prev) => {
          const merged = older.concat(prev)
          const ids = new Set<string>()
          const uniq: ChatMessage[] = []
          for (const m of merged) {
            const id = String(m?.id || '')
            if (!id || ids.has(id)) continue
            ids.add(id)
            uniq.push(m)
          }
          uniq.sort((a, b) => new Date(a.timestamp as any).getTime() - new Date(b.timestamp as any).getTime())
          return uniq
        })
        setOffset(nextOffset)
        setHasMore(res.data.length >= limit)
      } else {
        setHasMore(false)
      }
    } catch {
      setHasMore(false)
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    const offFocus = navigation.addListener('focus', () => {
      chatMessageCenter.setActiveConversation({ channel, targetUserId })
    })
    const offBlur = navigation.addListener('blur', () => {
      chatMessageCenter.setActiveConversation(null)
    })
    return () => {
      offFocus()
      offBlur()
    }
  }, [navigation, channel, targetUserId])

  useEffect(() => {
    if (!user) return

    const offStatus = chatSocket.onStatus((s) => {
      setConnected(s.connected)
      setStatusText(s.text)
    })

    const offMsg = chatSocket.onMessage((m) => {
      const type = m?.type
      const data = m?.data

      if (type === 'welcome' && Array.isArray(data?.onlineUsers)) {
        setOnlineUsers(data.onlineUsers.map((u: any) => ({ id: String(u.id), name: String(u.name), role: u.role })))
      }
      if (type === 'user:online' && data?.id) {
        setOnlineUsers((prev) => {
          const id = String(data.id)
          if (prev.some((x) => x.id === id)) return prev
          return prev.concat({ id, name: String(data.name || id), role: data.role })
        })
      }
      if (type === 'user:offline') {
        const id = data?.userId || data?.id
        if (id) setOnlineUsers((prev) => prev.filter((x) => x.id !== String(id)))
      }
      if (type === 'user:typing') {
        const userId = String(data?.userId || data?.user_id || '')
        if (!userId || userId === user.id) return
        const tChannel = String(data?.channel || 'public')
        const tTarget = data?.targetUserId || data?.target_user_id || null
        if (tChannel !== channel) return
        if (channel === 'private') {
          const relevant = userId === targetUserId || String(tTarget || '') === user.id
          if (!relevant) return
        }

        const isTyping = typeof data?.isTyping !== 'undefined' ? Boolean(data.isTyping) : Boolean(data.typing)
        if (isTyping) {
          typingIdsRef.current.add(userId)
          const prevTimer = typingTimers.current.get(userId)
          if (prevTimer) clearTimeout(prevTimer)
          const timer = setTimeout(() => {
            typingIdsRef.current.delete(userId)
            typingTimers.current.delete(userId)
            updateTypingIndicator(onlineUsers, typingIdsRef.current)
          }, 4000)
          typingTimers.current.set(userId, timer)
        } else {
          typingIdsRef.current.delete(userId)
          const prevTimer = typingTimers.current.get(userId)
          if (prevTimer) clearTimeout(prevTimer)
          typingTimers.current.delete(userId)
        }
        updateTypingIndicator(onlineUsers, typingIdsRef.current)
      }

      if (type === 'message:new') {
        const msg = normalizeMessage(data, user, targetUserName)
        if (!shouldShow(msg)) return
        addOrReplaceMessage(msg)
        if (msg.channel === 'private' && msg.senderId !== user.id) {
          chatSocket.send({ type: 'message:read', data: { messageId: msg.id } })
        }
      }

      if (type === 'error') {
        const msg = String(data?.message || '发生错误')
        Alert.alert('聊天错误', msg)
      }
    })

    chatSocket.connect(false).catch(() => {})
    loadCachedThenCloud()

    chatApi
      .onlineUsers()
      .then((res: any) => {
        if (res?.success && Array.isArray(res.data)) {
          setOnlineUsers(res.data.map((u: any) => ({ id: String(u.id), name: String(u.name), role: u.role })))
        }
      })
      .catch(() => {})

    if (channel === 'private' && targetUserId) {
      chatApi.markConversationRead(targetUserId).catch(() => {})
    }

    return () => {
      offStatus()
      offMsg()
      typingTimers.current.forEach((t) => clearTimeout(t))
      typingTimers.current.clear()
      typingIdsRef.current.clear()
    }
  }, [channel, targetUserId, user])

  useEffect(() => {
    updateTypingIndicator(onlineUsers, typingIdsRef.current)
  }, [onlineUsers])

  const sendText = async () => {
    if (!user) {
      navigation.navigate('Login')
      return
    }
    if (!connected) return
    const content = draft.trim()
    if (!content || sending) return
    setSending(true)
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const temp: ChatMessage = {
      id: tempId,
      content,
      channel,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      targetUserId,
      targetUserName: targetUserName || null,
      timestamp: Date.now(),
      messageType: 'text',
      clientStatus: 'sending',
    }
    const key = keyForPendingText(channel, targetUserId, content)
    pendingByTextKey.current.set(key, tempId)
    setMessages((prev) => prev.concat(temp))
    setDraft('')
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))

    const ok = chatSocket.send({
      type: 'message:send',
      data: {
        content,
        channel,
        targetUserId: channel === 'private' ? targetUserId : null,
        targetUserName: channel === 'private' ? targetUserName : null,
      },
    })

    if (!ok) {
      pendingByTextKey.current.delete(key)
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, clientStatus: 'failed' } : m)))
    }
    setSending(false)
  }

  const detectType = (url: string, mime?: string): ChatMessageType => {
    if (mime?.startsWith('image')) return 'image'
    if (mime?.startsWith('video')) return 'video'
    if (isVideoUrl(url)) return 'video'
    if (isImageUrl(url)) return 'image'
    return 'file'
  }

  const uploadAndSendImage = async () => {
    if (!user) {
      navigation.navigate('Login')
      return
    }
    if (!connected) return
    const picked = await pickOneImage()
    if (!picked) return

    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
    if (!token) {
      navigation.navigate('Login')
      return
    }

    let file: UploadableImage = picked
    try {
      file = await compressImageForUpload(file, {
        maxDimension: 960,
        targetBytes: 20 * 1024,
        initialQuality: 75,
        minQuality: 20,
        maxAttempts: 8,
      })
    } catch {
    }

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const temp: ChatMessage = {
      id: tempId,
      content: file.uri,
      channel,
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      targetUserId,
      targetUserName: targetUserName || null,
      timestamp: Date.now(),
      messageType: detectType(file.uri, file.type),
      clientStatus: 'sending',
    }
    setMessages((prev) => prev.concat(temp))
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }))

    try {
      const fd = new FormData()
      fd.append('file', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.name || `image_${Date.now()}.jpg`,
      } as any)

      const resp = await fetch(`${API_BASE_URL}/api/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const json = await resp.json().catch(() => null)
      if (!resp.ok || !json || !json.success || !json.url) throw new Error(json?.message || '上传失败')

      const fullUrl = `${API_BASE_URL}${json.url}`
      pendingByUrl.current.set(fullUrl, tempId)
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, content: fullUrl } : m)))

      const ok = chatSocket.send({
        type: 'message:send',
        data: {
          content: fullUrl,
          channel,
          targetUserId: channel === 'private' ? targetUserId : null,
          targetUserName: channel === 'private' ? targetUserName : null,
          messageType: 'image',
        },
      })
      if (!ok) throw new Error('发送失败')
    } catch (e: any) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, clientStatus: 'failed' } : m)))
      Alert.alert('发送失败', e?.message || '请稍后重试')
    }
  }

  useEffect(() => {
    if (!loading) chatStorage.saveMessages(channel, targetUserId, messages).catch(() => {})
  }, [messages])

  const onBack = () => {
    navigation.goBack()
  }

  const openUser = (u: ChatUser) => {
    setOnlinePanel(false)
    if (!user) return
    if (u.id === user.id) {
      Alert.alert('提示', '不能与自己聊天')
      return
    }
    navigation.replace('ChatRoom', { channel: 'private', targetUserId: u.id, targetUserName: u.name })
  }

  const renderItem = ({ item }: { item: ChatMessage }) => {
    if (!shouldShow(item)) return null
    const isOwn = user?.id && item.senderId === user.id
    const wrapStyle = [styles.bubbleWrap, isOwn ? styles.bubbleWrapOwn : styles.bubbleWrapOther]
    const headName = isOwn ? '我' : item.senderName || '未知用户'
    const role = item.senderRole ? ` · ${item.senderRole}` : ''

    const mt = (item.messageType || 'text').toLowerCase() as ChatMessageType
    const contentUrl = String(item.content || '')
    const showImage = mt === 'image' || (!mt || mt === 'text') && isImageUrl(contentUrl)

    return (
      <View style={wrapStyle as any}>
        <Text style={styles.bubbleHead} numberOfLines={1}>
          {headName}
          {role}
        </Text>

        {showImage ? (
          <Pressable onPress={() => setViewerUrl(contentUrl)}>
            <View style={styles.imageBox}>
              <Image source={{ uri: contentUrl }} style={styles.image} resizeMode="cover" />
              {item.clientStatus === 'sending' ? <SkeletonBlock style={styles.imageSkeleton} /> : null}
            </View>
          </Pressable>
        ) : (
          <View style={[styles.bubble, isOwn && styles.bubbleOwn]}>
            <Text style={[styles.bubbleText, isOwn && styles.bubbleTextOwn]}>{item.content}</Text>
          </View>
        )}

        {item.clientStatus === 'failed' ? (
          <Text style={{ color: theme.tokens.colors.danger, fontSize: 12, fontWeight: '800' }}>发送失败</Text>
        ) : null}
      </View>
    )
  }

  const typingText = typingNames.length === 0 ? '' : typingNames.length === 1 ? `${typingNames[0]} 正在输入...` : typingNames.length === 2 ? `${typingNames.join(' 和 ')} 正在输入...` : '多人正在输入...'

  return (
    <Screen>
      <ScreenTransition>
        <View style={styles.topBar}>
          <View style={styles.topBarRow}>
            <Pressable onPress={onBack} hitSlop={12}>
              <Text style={styles.back}>←</Text>
            </Pressable>
            <View style={styles.headerMid}>
              <Text style={styles.title} numberOfLines={1}>
                {titleText}
              </Text>
              <View style={styles.statusRow}>
                <View style={[styles.dot, connected && styles.dotOn]} />
                <Text style={styles.statusText}>{statusText}</Text>
              </View>
            </View>
            <Pressable onPress={() => setOnlinePanel(true)} hitSlop={12}>
              <View style={styles.iconBtn}>
                <Users size={18} color={theme.tokens.colors.textMuted} />
              </View>
            </Pressable>
          </View>
        </View>

        {viewerUrl ? (
          <Modal transparent visible onRequestClose={() => setViewerUrl('')}>
            <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)' }} onPress={() => setViewerUrl('')}>
              <Image source={{ uri: viewerUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
            </Pressable>
          </Modal>
        ) : null}

        {onlinePanel ? (
          <Modal transparent visible onRequestClose={() => setOnlinePanel(false)}>
            <View style={styles.panelBackdrop}>
              <Pressable style={{ position: 'absolute', inset: 0 } as any} onPress={() => setOnlinePanel(false)} />
              <View style={styles.panel}>
                <Text style={styles.panelTitle}>在线用户</Text>
                <View style={{ gap: 4 }}>
                  {onlineUsers.length === 0 ? (
                    <Text style={{ color: theme.tokens.colors.textMuted, textAlign: 'center', paddingVertical: 18 }}>暂无在线用户</Text>
                  ) : null}
                  <FlatList
                    data={onlineUsers}
                    keyExtractor={(i) => i.id}
                    renderItem={({ item }) => (
                      <Pressable onPress={() => (channel === 'public' ? openUser(item) : null)}>
                        <View style={styles.userRow}>
                          <View style={styles.userAvatar}>
                            <Text style={{ color: theme.tokens.colors.text, fontWeight: '900' }}>
                              {(item.name || '?')[0]?.toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={styles.userName}>{item.name}</Text>
                              {item.role === 'admin' ? <ShieldCheck size={14} color={theme.tokens.colors.textMuted} /> : null}
                            </View>
                            <Text style={styles.userRole}>{item.role || '用户'}</Text>
                          </View>
                          {channel === 'public' ? (
                            <Text style={{ color: theme.tokens.colors.textMuted, fontWeight: '800' }}>私聊</Text>
                          ) : null}
                        </View>
                      </Pressable>
                    )}
                    style={{ maxHeight: 420 }}
                  />
                  <View style={{ height: 10 }} />
                  <SecondaryButton title="关闭" onPress={() => setOnlinePanel(false)} />
                </View>
              </View>
            </View>
          </Modal>
        ) : null}

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <FlatList
            ref={listRef}
            data={messages.filter(shouldShow)}
            keyExtractor={(i) => i.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            onEndReachedThreshold={0.2}
            onEndReached={loadMore}
            ListHeaderComponent={
              loadingMore ? (
                <View style={{ paddingVertical: 8 }}>
                  <Text style={{ color: theme.tokens.colors.textMuted, textAlign: 'center' }}>加载更多…</Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              loading ? <Text style={{ color: theme.tokens.colors.textMuted }}>加载中…</Text> : <Text style={{ color: theme.tokens.colors.textMuted }}>暂无消息</Text>
            }
          />

          <View style={styles.inputBar}>
            <Text style={styles.typing}>{typingText}</Text>
            <View style={styles.inputRow}>
              <Pressable onPress={uploadAndSendImage} disabled={!connected}>
                <View style={[styles.attachBtn, !connected ? { opacity: 0.5 } : null]}>
                  <Text style={{ color: theme.tokens.colors.text, fontSize: 18 }}>🖼️</Text>
                </View>
              </Pressable>
              <TextInput
                style={styles.input}
                placeholder={connected ? '输入消息…' : '连接中…'}
                placeholderTextColor={theme.tokens.colors.textMuted}
                value={draft}
                onChangeText={onDraftChange}
                editable={connected}
                multiline
              />
              <View style={{ width: 96 }}>
                <PrimaryButton title="发送" onPress={sendText} disabled={!connected || !draft.trim() || sending} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </ScreenTransition>
    </Screen>
  )
}

export default ChatRoomScreen
