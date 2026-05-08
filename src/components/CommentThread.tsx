import React, { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Comment } from '../types'
import { useTheme } from '../context'
import { formatDateTime, parseDateSafe } from '../services/format'

export type CommentNode = Comment & { children: CommentNode[] }

export const buildCommentTree = (comments: Comment[]): CommentNode[] => {
  const map = new Map<string, CommentNode>()
  for (const c of comments) {
    map.set(String(c.id), { ...(c as any), children: [] })
  }

  const roots: CommentNode[] = []
  for (const node of map.values()) {
    const pid = node.parent_id == null ? null : String(node.parent_id)
    if (pid && map.has(pid) && pid !== String(node.id)) {
      map.get(pid)!.children.push(node)
    } else {
      roots.push(node)
    }
  }

  const sortNodes = (arr: CommentNode[]) => {
    arr.sort((a, b) => {
      const da = parseDateSafe(a.created_at)?.getTime() ?? 0
      const db = parseDateSafe(b.created_at)?.getTime() ?? 0
      return da - db
    })
    for (const n of arr) sortNodes(n.children)
  }
  sortNodes(roots)
  return roots
}

export type CommentThreadProps = {
  nodes: CommentNode[]
  onReply: (comment: CommentNode) => void
  depth?: number
}

export const CommentThread: React.FC<CommentThreadProps> = ({ nodes, onReply, depth = 0 }) => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          padding: 12,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        author: { color: theme.tokens.colors.text, fontWeight: '900' },
        time: { marginTop: 2, color: theme.tokens.colors.textMuted, fontSize: 12 },
        content: { marginTop: 8, color: theme.tokens.colors.text, lineHeight: 20 },
        actions: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
        reply: { color: theme.tokens.colors.accent, fontWeight: '900' },
      }),
    [theme],
  )

  return (
    <View style={{ gap: 10 }}>
      {nodes.map((c) => (
        <View key={c.id} style={{ paddingLeft: depth === 0 ? 0 : Math.min(18, depth * 10) }}>
          <View style={styles.item}>
            <Text style={styles.author}>{c.author_name || '匿名'}</Text>
            <Text style={styles.time}>{formatDateTime(c.created_at) || c.created_at}</Text>
            <Text style={styles.content}>{c.content}</Text>
            <View style={styles.actions}>
              <Pressable onPress={() => onReply(c)}>
                <Text style={styles.reply}>回复</Text>
              </Pressable>
            </View>
          </View>
          {c.children?.length ? <CommentThread nodes={c.children} onReply={onReply} depth={depth + 1} /> : null}
        </View>
      ))}
    </View>
  )
}
