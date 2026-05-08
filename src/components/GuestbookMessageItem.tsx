import React, { useMemo, useState } from 'react'
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../context'
import { formatDateTime } from '../services/format'
import { Card } from './Themed'
import { PrimaryButton, SecondaryButton, ThemedInput } from './Controls'
import { ADMIN_BADGE_LABEL, ADMIN_USER_ID, API_BASE_URL } from '../constants'
import { ShieldCheck } from 'lucide-react-native'
import { SkeletonBlock } from './SkeletonBlock'

export type GuestbookMessage = {
  id: string
  user_id?: string
  author_name?: string
  content?: string
  created_at?: any
  image_path?: string
  parent_id?: string | null
  replies?: GuestbookMessage[]
}

export type GuestbookMessageItemProps = {
  message: GuestbookMessage
  currentUserId?: string
  isAdmin?: boolean
  depth?: number
  parentAuthorName?: string
  onReply: (parentId: string, content: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onViewImage: (url: string) => void
}

export const GuestbookMessageItem: React.FC<GuestbookMessageItemProps> = ({
  message,
  currentUserId,
  isAdmin,
  depth = 0,
  parentAuthorName,
  onReply,
  onDelete,
  onViewImage,
}) => {
  const { theme } = useTheme()
  const [isReplying, setIsReplying] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [replyLoading, setReplyLoading] = useState(false)
  const [showReplies, setShowReplies] = useState(depth < 2)
  const [imageAspectRatio, setImageAspectRatio] = useState<number | null>(null)
  const [imageLoaded, setImageLoaded] = useState(false)

  const replies = Array.isArray(message.replies) ? message.replies : []
  const hasReplies = replies.length > 0

  const totalRepliesCount = useMemo(() => {
    const count = (arr: GuestbookMessage[]): number => {
      return arr.reduce((acc, r) => acc + 1 + count(Array.isArray(r.replies) ? r.replies : []), 0)
    }
    return count(replies)
  }, [replies])

  const canReply = Boolean(currentUserId)
  const isOwner = currentUserId && message.user_id && currentUserId === message.user_id
  const canDelete = Boolean(isAdmin || isOwner)

  const imageUrl = message.image_path ? `${API_BASE_URL}/api/messages/${message.id}/image` : ''

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: depth === 0 ? {} : { marginTop: 10 },
        row: { flexDirection: 'row', gap: 10 },
        avatar: {
          width: 32,
          height: 32,
          borderRadius: 999,
          backgroundColor: theme.type === 'dark' ? '#1f2937' : '#e5e7eb',
          borderWidth: theme.id === 'pixel' ? 2 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        avatarImage: { width: 32, height: 32 },
        avatarText: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 12,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        headerRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
        author: { color: theme.tokens.colors.text, fontWeight: '900' },
        badge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: theme.tokens.colors.accent,
          borderWidth: theme.id === 'pixel' ? 2 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
        },
        badgeText: {
          color: '#fff',
          fontWeight: '900',
          fontSize: 11,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        replyTo: { color: theme.tokens.colors.textMuted, fontSize: 12 },
        time: { color: theme.tokens.colors.textMuted, fontSize: 12 },
        content: { marginTop: 4, color: theme.tokens.colors.text, lineHeight: 20 },
        actions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
        action: { color: theme.tokens.colors.textMuted, fontWeight: '800', fontSize: 12 },
        actionDanger: { color: theme.tokens.colors.danger, fontWeight: '800', fontSize: 12 },
        actionActive: { color: theme.tokens.colors.accent },
        replyBox: { marginTop: 10, gap: 10 },
        replyButtons: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
        image: {
          marginTop: 10,
          width: '100%',
          borderRadius: theme.tokens.radii.lg,
          borderWidth: 1,
          borderColor: theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.background,
          maxHeight: 420,
        },
        imageSkeleton: {
          position: 'absolute',
          inset: 0,
          borderRadius: theme.tokens.radii.lg,
        },
      }),
    [depth, theme],
  )

  const submitReply = async () => {
    const content = replyContent.trim()
    if (!content || replyLoading) return
    setReplyLoading(true)
    try {
      await onReply(String(message.id), content)
      setReplyContent('')
      setIsReplying(false)
      setShowReplies(true)
    } finally {
      setReplyLoading(false)
    }
  }

  const confirmDelete = () => {
    Alert.alert('确认删除', '删除后不可恢复', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => onDelete(String(message.id)) },
    ])
  }

  const isOwnerBadge = message.user_id === ADMIN_USER_ID

  const contentNode = (
    <View style={styles.row}>
      <View style={styles.avatar}>
        {isOwnerBadge && theme.assets.profilePlaceholder ? (
          <Image source={theme.assets.profilePlaceholder} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarText}>{(message.author_name || '?')[0]?.toUpperCase()}</Text>
        )}
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.headerRow}>
          <Text style={styles.author}>{message.author_name || '匿名'}</Text>
          {isOwnerBadge ? (
            <View style={styles.badge}>
              <ShieldCheck size={14} color={'#fff'} />
              <Text style={styles.badgeText}>{ADMIN_BADGE_LABEL}</Text>
            </View>
          ) : null}
          {depth >= 2 && parentAuthorName ? <Text style={styles.replyTo}>回复 @{parentAuthorName}</Text> : null}
          <Text style={styles.time}>{formatDateTime(message.created_at) || String(message.created_at || '')}</Text>
        </View>
        <Text style={styles.content}>{message.content || ''}</Text>

        {imageUrl ? (
          <Pressable onPress={() => onViewImage(imageUrl)}>
            <View style={[styles.image, { aspectRatio: imageAspectRatio || 16 / 9 }]}
            >
              <Image
                source={{ uri: imageUrl }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="contain"
                onLoad={(e) => {
                  const w = e?.nativeEvent?.source?.width
                  const h = e?.nativeEvent?.source?.height
                  if (typeof w === 'number' && typeof h === 'number' && w > 0 && h > 0) {
                    setImageAspectRatio(w / h)
                  }
                }}
                onLoadEnd={() => setImageLoaded(true)}
                onError={() => setImageLoaded(true)}
              />
              {!imageLoaded ? <SkeletonBlock style={styles.imageSkeleton} /> : null}
            </View>
          </Pressable>
        ) : null}

        <View style={styles.actions}>
          {canReply ? (
            <Pressable onPress={() => setIsReplying((v) => !v)}>
              <Text style={[styles.action, isReplying && styles.actionActive]}>回复</Text>
            </Pressable>
          ) : null}

          {hasReplies ? (
            <Pressable onPress={() => setShowReplies((v) => !v)}>
              <Text style={styles.action}>{showReplies ? '收起' : `${totalRepliesCount} 条回复`}</Text>
            </Pressable>
          ) : null}

          {canDelete ? (
            <Pressable onPress={confirmDelete}>
              <Text style={styles.actionDanger}>删除</Text>
            </Pressable>
          ) : null}
        </View>

        {isReplying ? (
          <View style={styles.replyBox}>
            <ThemedInput
              placeholder={`回复 @${message.author_name || '匿名'}…`}
              value={replyContent}
              onChangeText={setReplyContent}
              editable={!replyLoading}
              multiline
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
            <View style={styles.replyButtons}>
              <SecondaryButton title="取消" onPress={() => setIsReplying(false)} disabled={replyLoading} />
              <PrimaryButton title={replyLoading ? '发送中…' : '发送'} onPress={submitReply} disabled={replyLoading} />
            </View>
          </View>
        ) : null}

        {hasReplies && showReplies ? (
          <View style={{ marginTop: 12, paddingLeft: 42 }}>
            {replies.map((r) => (
              <GuestbookMessageItem
                key={String(r.id)}
                message={r}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
                depth={depth + 1}
                parentAuthorName={message.author_name}
                onReply={onReply}
                onDelete={onDelete}
                onViewImage={onViewImage}
              />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  )

  if (depth === 0) {
    return (
      <View style={styles.container}>
        <Card>{contentNode}</Card>
      </View>
    )
  }

  return <View style={styles.container}>{contentNode}</View>
}
