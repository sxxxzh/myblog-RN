import React, { useMemo, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../context'
import { formatDateTime } from '../services/format'
import { Card } from './Themed'
import { PrimaryButton, SecondaryButton, ThemedInput } from './Controls'
import { ADMIN_BADGE_LABEL, ADMIN_USER_ID } from '../constants'
import { ShieldCheck } from 'lucide-react-native'

export type PostComment = {
  id: string
  user_id?: string
  author_name?: string
  content?: string
  created_at?: any
  parent_id?: string | null
  replies?: PostComment[]
}

export type PostCommentItemProps = {
  comment: PostComment
  currentUserId?: string
  isAdmin?: boolean
  depth?: number
  parentAuthorName?: string
  onReply: (parentId: string, content: string) => Promise<void>
}

export const PostCommentItem: React.FC<PostCommentItemProps> = ({
  comment,
  currentUserId,
  isAdmin,
  depth = 0,
  parentAuthorName,
  onReply,
}) => {
  const { theme } = useTheme()
  const [isReplying, setIsReplying] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [replyLoading, setReplyLoading] = useState(false)
  const [showReplies, setShowReplies] = useState(depth < 2)

  const replies = Array.isArray(comment.replies) ? comment.replies : []
  const hasReplies = replies.length > 0

  const totalRepliesCount = useMemo(() => {
    const count = (arr: PostComment[]): number => {
      return arr.reduce((acc, r) => acc + 1 + count(Array.isArray(r.replies) ? r.replies : []), 0)
    }
    return count(replies)
  }, [replies])

  const canReply = Boolean(currentUserId)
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
        actionActive: { color: theme.tokens.colors.accent },
        replyBox: { marginTop: 10, gap: 10 },
        replyButtons: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
      }),
    [depth, theme],
  )

  const submitReply = async () => {
    const content = replyContent.trim()
    if (!content || replyLoading) return
    setReplyLoading(true)
    try {
      await onReply(String(comment.id), content)
      setReplyContent('')
      setIsReplying(false)
      setShowReplies(true)
    } finally {
      setReplyLoading(false)
    }
  }

  const isOwner = currentUserId && comment.user_id && currentUserId === comment.user_id
  const canDelete = Boolean(isAdmin || isOwner)
  void canDelete

  const isOwnerBadge = comment.user_id === ADMIN_USER_ID

  return (
    <View style={styles.container}>
      {depth === 0 ? (
        <Card>
          <View style={styles.row}>
            <View style={styles.avatar}>
              {isOwnerBadge && theme.assets.profilePlaceholder ? (
                <Image source={theme.assets.profilePlaceholder} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{(comment.author_name || '?')[0]?.toUpperCase()}</Text>
              )}
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.headerRow}>
                <Text style={styles.author}>{comment.author_name || '匿名'}</Text>
                {isOwnerBadge ? (
                  <View style={styles.badge}>
                    <ShieldCheck size={14} color={'#fff'} />
                    <Text style={styles.badgeText}>{ADMIN_BADGE_LABEL}</Text>
                  </View>
                ) : null}
                <Text style={styles.time}>{formatDateTime(comment.created_at) || String(comment.created_at || '')}</Text>
              </View>
              <Text style={styles.content}>{comment.content || ''}</Text>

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
              </View>

              {isReplying ? (
                <View style={styles.replyBox}>
                  <ThemedInput
                    placeholder={`回复 @${comment.author_name || '匿名'}…`}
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
            </View>
          </View>

          {hasReplies && showReplies ? (
            <View style={{ marginTop: 12, paddingLeft: 42 }}>
              {replies.map((r) => (
                <PostCommentItem
                  key={String(r.id)}
                  comment={r}
                  currentUserId={currentUserId}
                  isAdmin={isAdmin}
                  depth={depth + 1}
                  parentAuthorName={comment.author_name}
                  onReply={onReply}
                />
              ))}
            </View>
          ) : null}
        </Card>
      ) : (
        <View>
          <View style={styles.row}>
            <View style={styles.avatar}>
              {isOwnerBadge && theme.assets.profilePlaceholder ? (
                <Image source={theme.assets.profilePlaceholder} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{(comment.author_name || '?')[0]?.toUpperCase()}</Text>
              )}
            </View>

            <View style={{ flex: 1 }}>
              <View style={styles.headerRow}>
                <Text style={styles.author}>{comment.author_name || '匿名'}</Text>
                {isOwnerBadge ? (
                  <View style={styles.badge}>
                    <ShieldCheck size={14} color={'#fff'} />
                    <Text style={styles.badgeText}>{ADMIN_BADGE_LABEL}</Text>
                  </View>
                ) : null}
                {depth >= 2 && parentAuthorName ? <Text style={styles.replyTo}>回复 @{parentAuthorName}</Text> : null}
                <Text style={styles.time}>{formatDateTime(comment.created_at) || String(comment.created_at || '')}</Text>
              </View>
              <Text style={styles.content}>{comment.content || ''}</Text>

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
              </View>

              {isReplying ? (
                <View style={styles.replyBox}>
                  <ThemedInput
                    placeholder={`回复 @${comment.author_name || '匿名'}…`}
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
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
