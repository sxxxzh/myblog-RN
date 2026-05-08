import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Calendar, Clock, User, X } from 'lucide-react-native'
import type { Todo, TodoComment } from '../types'
import { useAuth, useTheme } from '../context'
import { api } from '../services/api'
import { formatDateTime, parseDateSafe } from '../services/format'
import { Card } from './Themed'
import { PostCommentItem, PostComment } from './PostCommentItem'
import { PrimaryButton, ThemedInput } from './Controls'

export type TodoDetailModalProps = {
  todo: Todo
  visible: boolean
  onClose: () => void
}

const statusLabel = (s: string) => {
  if (s === 'pending') return '待办'
  if (s === 'in_progress') return '进行中'
  if (s === 'completed') return '已完成'
  return s
}

const priorityPill = (type: 'light' | 'dark' | 'custom', p: string) => {
  const dark = type === 'dark'
  if (p === 'urgent') return { bg: dark ? 'rgba(239,68,68,0.18)' : '#fee2e2', text: dark ? '#fecaca' : '#991b1b' }
  if (p === 'high') return { bg: dark ? 'rgba(249,115,22,0.18)' : '#ffedd5', text: dark ? '#fed7aa' : '#9a3412' }
  if (p === 'medium') return { bg: dark ? 'rgba(234,179,8,0.18)' : '#fef9c3', text: dark ? '#fde68a' : '#854d0e' }
  return { bg: dark ? 'rgba(59,130,246,0.22)' : '#dbeafe', text: dark ? '#bfdbfe' : '#1e40af' }
}

const mapComments = (data: TodoComment[]): PostComment[] => {
  return (data || []).map((c) => ({
    id: String(c.id),
    content: c.content,
    author_name: c.author,
    user_id: c.author_id || undefined,
    created_at: c.created_at,
    replies: c.children ? mapComments(c.children) : [],
  }))
}

export const TodoDetailModal: React.FC<TodoDetailModalProps> = ({ todo, visible, onClose }) => {
  const { theme } = useTheme()
  const { user } = useAuth()
  const pill = priorityPill(theme.type, todo.priority)

  const [comments, setComments] = useState<PostComment[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const styles = useMemo(
    () =>
      StyleSheet.create({
        overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', padding: 16, justifyContent: 'center' },
        modal: {
          maxHeight: '90%',
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.card,
          overflow: 'hidden',
          ...(theme.effects.card.shadowStyle as any),
        },
        header: {
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        },
        pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
        pill: {
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: theme.type === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
          borderWidth: theme.id === 'pixel' ? 1 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
        },
        priorityPill: { backgroundColor: pill.bg },
        pillText: {
          color: theme.tokens.colors.textMuted,
          fontSize: 11,
          fontWeight: '900',
          textTransform: 'uppercase',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        priorityText: { color: pill.text },
        title: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 18,
          lineHeight: 24,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        closeBtn: { padding: 6 },
        body: { padding: 14 },
        content: { color: theme.tokens.colors.text, lineHeight: 20 },
        metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 },
        metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
        metaText: { color: theme.tokens.colors.textMuted, fontSize: 12, fontWeight: '800' },
        divider: {
          marginTop: 16,
          marginBottom: 12,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        sectionTitle: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 16,
          marginBottom: 12,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
      }),
    [pill.bg, pill.text, theme],
  )

  const fetchComments = async () => {
    setLoadingComments(true)
    try {
      const res = await api.todos.getComments(todo.id)
      const data = Array.isArray(res?.data) ? (res.data as TodoComment[]) : []
      setComments(mapComments(data))
    } catch {
      setComments([])
    } finally {
      setLoadingComments(false)
    }
  }

  useEffect(() => {
    if (!visible) return
    fetchComments()
  }, [todo.id, visible])

  const submitComment = async () => {
    if (!user) return
    const content = newComment.trim()
    if (!content) return
    setSubmitting(true)
    try {
      await api.todos.addComment(todo.id, content)
      setNewComment('')
      await fetchComments()
    } finally {
      setSubmitting(false)
    }
  }

  const due = parseDateSafe(todo.due_date)
  const dueLabel = due ? due.toLocaleDateString() : ''

  return (
    <Modal transparent visible={visible} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={{ position: 'absolute', inset: 0 }} onPress={onClose} />
        <View style={styles.modal}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <View style={styles.pills}>
                <View style={[styles.pill, styles.priorityPill]}>
                  <Text style={[styles.pillText, styles.priorityText]}>{todo.priority}</Text>
                </View>
                <View style={styles.pill}>
                  <Text style={styles.pillText}>{statusLabel(todo.status)}</Text>
                </View>
              </View>
              <Text style={styles.title}>{todo.title}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <X size={18} color={theme.tokens.colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView>
            <View style={styles.body}>
              <Text style={styles.content}>{todo.content}</Text>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <User size={14} color={theme.tokens.colors.textMuted} />
                  <Text style={styles.metaText}>{todo.author}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Calendar size={14} color={theme.tokens.colors.textMuted} />
                  <Text style={styles.metaText}>{formatDateTime(todo.created_at) || String(todo.created_at || '')}</Text>
                </View>
                {dueLabel ? (
                  <View style={styles.metaItem}>
                    <Clock size={14} color={theme.tokens.colors.danger} />
                    <Text style={[styles.metaText, { color: theme.tokens.colors.danger }]}>{`截止 ${dueLabel}`}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>{`评论 (${comments.length})`}</Text>

              {user ? (
                <Card style={{ padding: 14, marginBottom: 14 }}>
                  <ThemedInput
                    placeholder="写下你的评论…"
                    value={newComment}
                    onChangeText={setNewComment}
                    editable={!submitting}
                    multiline
                    style={{ minHeight: 80, textAlignVertical: 'top' }}
                  />
                  <View style={{ height: 12 }} />
                  <PrimaryButton title={submitting ? '发送中…' : '发表评论'} onPress={submitComment} disabled={submitting} />
                </Card>
              ) : (
                <Card style={{ padding: 14, marginBottom: 14 }}>
                  <Text style={{ color: theme.tokens.colors.textMuted, textAlign: 'center' }}>登录后才能发表评论</Text>
                </Card>
              )}

              {loadingComments ? (
                <View style={{ paddingVertical: 12, alignItems: 'center' }}>
                  <ActivityIndicator />
                </View>
              ) : comments.length ? (
                <View style={{ gap: 12 }}>
                  {comments.map((c) => (
                    <PostCommentItem
                      key={String(c.id)}
                      comment={c}
                      currentUserId={user?.id}
                      isAdmin={user?.role === 'admin'}
                      onReply={async (parentId, content) => {
                        await api.todos.addComment(todo.id, content, Number(parentId))
                        await fetchComments()
                      }}
                    />
                  ))}
                </View>
              ) : (
                <Text style={{ color: theme.tokens.colors.textMuted, textAlign: 'center', paddingVertical: 10 }}>暂无评论</Text>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
