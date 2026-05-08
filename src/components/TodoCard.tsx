import React, { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Clock } from 'lucide-react-native'
import type { Todo } from '../types'
import { useTheme } from '../context'
import { parseDateSafe } from '../services/format'

export type TodoCardProps = {
  todo: Todo
  onPress: () => void
}

const priorityBorder = (p: string) => {
  if (p === 'urgent') return '#ef4444'
  if (p === 'high') return '#f97316'
  if (p === 'medium') return '#eab308'
  return '#3b82f6'
}

const priorityPill = (type: 'light' | 'dark' | 'custom', p: string) => {
  const dark = type === 'dark'
  if (p === 'urgent') return { bg: dark ? 'rgba(239,68,68,0.18)' : '#fee2e2', text: dark ? '#fecaca' : '#991b1b' }
  if (p === 'high') return { bg: dark ? 'rgba(249,115,22,0.18)' : '#ffedd5', text: dark ? '#fed7aa' : '#9a3412' }
  if (p === 'medium') return { bg: dark ? 'rgba(234,179,8,0.18)' : '#fef9c3', text: dark ? '#fde68a' : '#854d0e' }
  return { bg: dark ? 'rgba(59,130,246,0.22)' : '#dbeafe', text: dark ? '#bfdbfe' : '#1e40af' }
}

export const TodoCard: React.FC<TodoCardProps> = ({ todo, onPress }) => {
  const { theme } = useTheme()
  const pill = priorityPill(theme.type, todo.priority)

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.tokens.colors.card,
          borderRadius: theme.tokens.radii.xl,
          padding: 14,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          borderLeftWidth: theme.id === 'pixel' ? 4 : 3,
          borderLeftColor: theme.id === 'pixel' ? '#000' : priorityBorder(todo.priority),
          ...(theme.effects.card.shadowStyle as any),
        },
        title: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 13,
          lineHeight: 18,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
        pill: {
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: pill.bg,
          borderWidth: theme.id === 'pixel' ? 1 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
        },
        pillText: {
          color: pill.text,
          fontSize: 10,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          textTransform: 'uppercase',
        },
        due: { flexDirection: 'row', alignItems: 'center', gap: 6 },
        dueText: { color: theme.tokens.colors.textMuted, fontSize: 11, fontWeight: '800' },
      }),
    [pill.bg, pill.text, theme, todo.priority],
  )

  const due = parseDateSafe(todo.due_date)
  const dueLabel = due ? due.toLocaleDateString() : ''

  return (
    <Pressable onPress={onPress}>
      <View style={styles.card}>
        <Text style={styles.title} numberOfLines={2}>
          {todo.title}
        </Text>
        <View style={styles.metaRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{todo.priority}</Text>
          </View>
          {dueLabel ? (
            <View style={styles.due}>
              <Clock size={12} color={theme.tokens.colors.textMuted} />
              <Text style={styles.dueText}>{dueLabel}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  )
}
