import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { Screen, Card } from '../components/Themed'
import { useAuth, useTheme } from '../context'
import { chatApi } from '../services/chatApi'
import { chatSocket } from '../services/chatSocket'
import type { ChatMessage, ConversationItem } from '../services/chatTypes'
import { chatMessageCenter } from '../services/chatMessageCenter'
import { Skeleton } from '../components/Skeleton'
import { ScreenTransition } from '../components/ScreenTransition'
import { PrimaryButton } from '../components/Controls'

const formatRelativeTime = (ts: any) => {
  if (!ts) return '刚刚'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return '刚刚'
  const now = Date.now()
  const diff = now - d.getTime()
  if (diff < 60_000) return '刚刚'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}分钟前`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}小时前`
  return d.toLocaleDateString('zh-CN')
}

const isImageMessage = (m: any) => {
  const t = String(m?.message_type || m?.messageType || '').toLowerCase()
  if (t === 'image') return true
  const url = String(m?.content || m?.text || '').toLowerCase()
  if (!url) return false
  const exts = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg']
  return exts.some((e) => url.includes(e)) || url.includes('/api/files/')
}

const previewText = (m: any) => {
  if (isImageMessage(m)) return '图片'
  const t = String(m?.message_type || m?.messageType || '').toLowerCase()
  if (t === 'video') return '视频'
  return String(m?.content || m?.text || m?.lastMessageContent || '').trim() || '暂无消息'
}

const normalizeWsMessage = (raw: any): ChatMessage => {
  return {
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
}

const ChatHomeScreen = () => {
  const navigation = useNavigation<any>()
  const { theme } = useTheme()
  const { user } = useAuth()

  useEffect(() => {
    const offFocus = navigation.addListener('focus', () => {
      chatMessageCenter.setActiveConversation(null)
    })
    return offFocus
  }, [navigation])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [publicStats, setPublicStats] = useState<{ users: number; messages: number } | null>(null)
  const [publicPreview, setPublicPreview] = useState<string>('欢迎来到墨聊，品茶论道，畅所欲言...')
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set())

  const currentUserIdRef = useRef<string | null>(null)
  currentUserIdRef.current = user?.id || null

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
        title: {
          fontSize: 30,
          fontWeight: '900',
          color: theme.tokens.colors.text,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        list: { flexGrow: 1, padding: theme.tokens.spacing.screen, paddingBottom: 24 },
        roomCard: { padding: 0 },
        roomHeader: {
          paddingHorizontal: theme.tokens.spacing.card,
          paddingVertical: 12,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        },
        roomTitle: { color: theme.tokens.colors.text, fontWeight: '900', fontSize: 18 },
        roomStats: { color: theme.tokens.colors.textMuted, fontWeight: '800', fontSize: 12 },
        roomPreview: { paddingHorizontal: theme.tokens.spacing.card, paddingVertical: 12, color: theme.tokens.colors.textMuted },
        sectionHeader: { marginTop: 16, marginBottom: 10, color: theme.tokens.colors.text, fontWeight: '900', fontSize: 16 },
        convRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
        avatarWrap: { width: 40, height: 40, position: 'relative' },
        avatar: {
          width: 40,
          height: 40,
          borderRadius: 999,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        avatarText: { color: theme.tokens.colors.text, fontWeight: '900' },
        onlineDot: {
          position: 'absolute',
          right: -1,
          bottom: -1,
          width: 12,
          height: 12,
          borderRadius: 999,
          borderWidth: 2,
          borderColor: theme.tokens.colors.card,
          backgroundColor: '#22c55e',
        },
        offlineDot: { backgroundColor: theme.tokens.colors.textMuted },
        convName: { color: theme.tokens.colors.text, fontWeight: '900' },
        convMsg: { marginTop: 2, color: theme.tokens.colors.textMuted },
        rightMeta: { alignItems: 'flex-end', gap: 6 },
        time: { color: theme.tokens.colors.textMuted, fontSize: 12 },
        unread: {
          minWidth: 22,
          height: 22,
          paddingHorizontal: 6,
          borderRadius: 999,
          backgroundColor: theme.tokens.colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
        },
        unreadText: { color: '#fff', fontWeight: '900', fontSize: 12 },
      }),
    [theme],
  )

  const rebuildOnline = (arr: any[]) => {
    const s = new Set<string>()
    arr.forEach((u) => {
      if (u?.id) s.add(String(u.id))
    })
    setOnlineIds(s)
  }

  const refreshAll = async (mode: 'init' | 'refresh') => {
    if (!user) return
    try {
      if (mode === 'refresh') setRefreshing(true)
      if (mode === 'init') setLoading(true)

      const v = await chatApi.verify()
      if (!v?.success) throw new Error(v?.message || 'token 无效')

      const [statsRes, contactsRes, unreadRes, onlineRes] = await Promise.all([
        chatApi.systemStats().catch(() => null),
        chatApi.contacts(50, 0).catch(() => null),
        chatApi.unreadCount().catch(() => null),
        chatApi.onlineUsers().catch(() => null),
      ])

      const onlineArr = (onlineRes as any)?.success ? (onlineRes as any).data || [] : []
      rebuildOnline(Array.isArray(onlineArr) ? onlineArr : [])

      if ((statsRes as any)?.success && (statsRes as any)?.data) {
        const d = (statsRes as any).data
        setPublicStats({ users: Number(d.total_users || 0), messages: Number(d.total_messages || 0) })
      }

      if ((contactsRes as any)?.success && (contactsRes as any)?.public_last_message) {
        const pm = (contactsRes as any).public_last_message
        const sender = pm.senderName || pm.sender_name || '未知用户'
        const content = previewText(pm)
        setPublicPreview(`${sender}: ${content}`)
      }

      const unreadMap = new Map<string, number>()
      if ((unreadRes as any)?.success && Array.isArray((unreadRes as any)?.data)) {
        ;(unreadRes as any).data.forEach((x: any) => {
          const k = String(x.otherUserId || x.other_user_id || '')
          const v2 = Number(x.unread || 0)
          if (k) unreadMap.set(k, v2)
        })
      }

      const items: ConversationItem[] = []
      if ((contactsRes as any)?.success && Array.isArray((contactsRes as any)?.data)) {
        ;(contactsRes as any).data.forEach((c: any) => {
          const id = String(c.other_user_id || c.otherUserId || '')
          if (!id) return
          const ts = c.timestamp || c.lastAt || Date.now()
          const tms = new Date(ts).getTime()
          items.push({
            id,
            name: String(c.other_user_name || c.otherUserName || '未知用户'),
            lastMessage: previewText(c),
            lastTime: formatRelativeTime(ts),
            timestamp: Number.isFinite(tms) ? tms : Date.now(),
            isOnline: onlineIds.has(id) || (Array.isArray(onlineArr) && onlineArr.some((u: any) => String(u?.id) === id)),
            unreadCount: unreadMap.get(id) || 0,
          })
        })
      }

      items.sort((a, b) => b.timestamp - a.timestamp)
      setConversations(items)
    } catch (e: any) {
      Alert.alert('聊天初始化失败', e?.message || '请稍后重试')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    const offStatus = chatSocket.onStatus(() => {})
    const offMsg = chatSocket.onMessage((m) => {
      const type = m?.type
      const data = m?.data
      if (type === 'welcome' && data?.onlineUsers) {
        rebuildOnline(Array.isArray(data.onlineUsers) ? data.onlineUsers : [])
      }
      if (type === 'user:online' && data?.id) {
        setOnlineIds((prev) => {
          const next = new Set(prev)
          next.add(String(data.id))
          return next
        })
      }
      if (type === 'user:offline') {
        const id = data?.userId || data?.id
        if (id) {
          setOnlineIds((prev) => {
            const next = new Set(prev)
            next.delete(String(id))
            return next
          })
        }
      }
      if (type === 'message:new') {
        const msg = normalizeWsMessage(data)
        if (msg.channel !== 'private') return
        const currentId = currentUserIdRef.current
        if (!currentId) return
        const otherUserId = msg.senderId === currentId ? String(msg.targetUserId || '') : msg.senderId
        if (!otherUserId) return

        setConversations((prev) => {
          const next = prev.slice()
          const idx = next.findIndex((c) => c.id === otherUserId)
          const ts = new Date(msg.timestamp as any).getTime()
          const lastTime = formatRelativeTime(msg.timestamp)
          const lastMessage = previewText(msg)
          if (idx === -1) {
            next.unshift({
              id: otherUserId,
              name: msg.senderId === currentId ? String(msg.targetUserName || otherUserId) : msg.senderName || otherUserId,
              lastMessage,
              lastTime,
              timestamp: Number.isFinite(ts) ? ts : Date.now(),
              isOnline: onlineIds.has(otherUserId),
              unreadCount: msg.senderId !== currentId ? 1 : 0,
            })
            return next
          }
          const ex = next[idx]
          const unread = msg.senderId !== currentId ? (ex.unreadCount || 0) + 1 : ex.unreadCount || 0
          next[idx] = { ...ex, lastMessage, lastTime, timestamp: Number.isFinite(ts) ? ts : Date.now(), unreadCount: unread }
          next.sort((a, b) => b.timestamp - a.timestamp)
          return next
        })
      }
    })

    chatSocket.connect(false).catch(() => {})
    refreshAll('init')

    return () => {
      offStatus()
      offMsg()
    }
  }, [user])

  useEffect(() => {
    setConversations((prev) => prev.map((c) => ({ ...c, isOnline: onlineIds.has(c.id) })))
  }, [onlineIds])

  const openPublic = () => {
    if (!user) {
      navigation.navigate('Login')
      return
    }
    navigation.navigate('ChatRoom', { channel: 'public' })
  }

  const openPrivate = async (conv: ConversationItem) => {
    if (!user) {
      navigation.navigate('Login')
      return
    }
    try {
      await chatApi.markConversationRead(conv.id)
    } catch {
    }
    setConversations((prev) => prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c)))
    navigation.navigate('ChatRoom', { channel: 'private', targetUserId: conv.id, targetUserName: conv.name })
  }

  const renderConversation = ({ item }: { item: ConversationItem }) => {
    return (
      <Pressable onPress={() => openPrivate(item)}>
        <Card style={{ marginTop: 12 } as any}>
          <View style={styles.convRow}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(item.name || '?')[0]?.toUpperCase()}</Text>
              </View>
              <View style={[styles.onlineDot, !item.isOnline && styles.offlineDot]} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.convName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.convMsg} numberOfLines={1}>
                {item.lastMessage}
              </Text>
            </View>
            <View style={styles.rightMeta}>
              <Text style={styles.time}>{item.lastTime}</Text>
              {item.unreadCount > 0 ? (
                <View style={styles.unread}>
                  <Text style={styles.unreadText}>{item.unreadCount}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </Card>
      </Pressable>
    )
  }

  if (!user) {
    return (
      <Screen>
        <ScreenTransition>
          <View style={styles.topBar}>
            <View style={styles.topBarRow}>
              <Text style={styles.title}>墨聊</Text>
            </View>
          </View>
          <View style={styles.list}>
            <Card style={{ gap: 12 } as any}>
              <Text style={{ color: theme.tokens.colors.text, fontWeight: '900', fontSize: 16 }}>需要登录</Text>
              <Text style={{ color: theme.tokens.colors.textMuted }}>登录后才能进入聊天</Text>
              <PrimaryButton title="去登录" onPress={() => navigation.navigate('Login')} />
            </Card>
          </View>
        </ScreenTransition>
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenTransition>
        <View style={styles.topBar}>
          <View style={styles.topBarRow}>
            <Text style={styles.title}>墨聊</Text>
          </View>
        </View>

        <FlatList
          data={conversations}
          keyExtractor={(i) => i.id}
          renderItem={renderConversation}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => refreshAll('refresh')} />}
          ListHeaderComponent={
            <>
              <Pressable onPress={openPublic}>
                <Card style={styles.roomCard as any}>
                  <View style={styles.roomHeader}>
                    <Text style={styles.roomTitle}>🌸 墨香茶室</Text>
                    <Text style={styles.roomStats}>
                      {publicStats ? `👥 ${publicStats.users}人 · 💬 ${publicStats.messages}消息` : '👥 -- · 💬 --'}
                    </Text>
                  </View>
                  <Text style={styles.roomPreview} numberOfLines={2}>
                    {publicPreview}
                  </Text>
                </Card>
              </Pressable>

              <Text style={styles.sectionHeader}>💬 最近联系</Text>
              {loading ? (
                <Card style={{ gap: 10 } as any}>
                  <Skeleton width={140} height={12} />
                  <Skeleton width={'92%'} height={12} />
                  <Skeleton width={'78%'} height={12} />
                </Card>
              ) : null}
            </>
          }
          ListEmptyComponent={!loading ? <Text style={{ color: theme.tokens.colors.textMuted }}>暂无联系人</Text> : null}
        />
      </ScreenTransition>
    </Screen>
  )
}

export default ChatHomeScreen
