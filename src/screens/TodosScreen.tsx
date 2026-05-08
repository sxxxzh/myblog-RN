import React, { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { api } from '../services/api'
import type { Todo } from '../types'
import { Screen, Card } from '../components/Themed'
import { useTheme } from '../context'
import { Skeleton } from '../components/Skeleton'
import { TodoCard } from '../components/TodoCard'
import { TodoDetailModal } from '../components/TodoDetailModal'
import { Kanban, List } from 'lucide-react-native'
import { ScreenTransition } from '../components/ScreenTransition'

const COLUMNS: Array<{ id: 'pending' | 'in_progress' | 'completed'; title: string }> = [
  { id: 'pending', title: '待办' },
  { id: 'in_progress', title: '进行中' },
  { id: 'completed', title: '已完成' },
]

const TodosScreen = () => {
  const { theme } = useTheme()
  const { width } = useWindowDimensions()
  const isMobile = width < 768
  const [items, setItems] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null)
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board')

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, padding: theme.tokens.spacing.screen, paddingBottom: 24 },
        headerBar: {
          marginTop: 0,
          paddingVertical: 10,
          backgroundColor: theme.tokens.colors.card,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        headerTopRow: {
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
        viewBtnsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
        viewBtn: {
          padding: 10,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
          backgroundColor: 'transparent',
        },
        viewBtnActive: {
          backgroundColor: theme.type === 'dark' ? 'rgba(99,102,241,0.25)' : 'rgba(37,99,235,0.14)',
        },
        columns: { flexDirection: 'row', gap: 20, paddingBottom: 16 },
        col: {
          width: 300,
          borderRadius: theme.tokens.radii.xl,
          padding: 14,
          backgroundColor: theme.type === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
          borderWidth: theme.id === 'pixel' ? 2 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
        },
        colHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
        colTitle: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        count: {
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: theme.type === 'dark' ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.7)',
        },
        countText: { color: theme.tokens.colors.textMuted, fontWeight: '900', fontSize: 12 },
        listWrap: { paddingBottom: 24 },
        emptyText: { color: theme.tokens.colors.textMuted, textAlign: 'center', paddingVertical: 24 },
      }),
    [theme],
  )

  const load = async () => {
    try {
      setLoading(true)
      const res = await api.todos.list({ limit: 100 })
      const data = Array.isArray(res?.data) ? res.data : []
      setItems(data)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const grouped = useMemo(() => {
    const by: Record<string, Todo[]> = { pending: [], in_progress: [], completed: [] }
    for (const t of items) {
      const k = String(t.status)
      if (by[k]) by[k].push(t)
    }
    return by
  }, [items])

  return (
    <Screen>
      <ScreenTransition>
        <View style={styles.headerBar}>
          <View style={styles.headerTopRow}>
            <Text style={styles.title}>计划</Text>
            <View style={styles.viewBtnsRow}>
              <Pressable onPress={() => setViewMode('board')}>
                <View style={[styles.viewBtn, viewMode === 'board' && styles.viewBtnActive]}>
                  <Kanban size={20} color={viewMode === 'board' ? theme.tokens.colors.accent : theme.tokens.colors.textMuted} />
                </View>
              </Pressable>
              <Pressable onPress={() => setViewMode('list')}>
                <View style={[styles.viewBtn, viewMode === 'list' && styles.viewBtnActive]}>
                  <List size={20} color={viewMode === 'list' ? theme.tokens.colors.accent : theme.tokens.colors.textMuted} />
                </View>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.container}>
          {loading ? (
          <ScrollView
            style={{ flex: 1 }}
            horizontal={!isMobile}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            contentContainerStyle={[styles.columns, { flexDirection: isMobile ? 'column' : 'row' }]}
          >
            {COLUMNS.map((c) => (
              <View key={c.id} style={[styles.col, isMobile && { width: '100%' }]}>
                <View style={styles.colHeader}>
                  <Skeleton width={90} height={14} />
                  <Skeleton width={34} height={18} radius={999} />
                </View>
                <View style={{ gap: 12 }}>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i} style={{ padding: 14 }}>
                      <Skeleton width={'78%'} height={12} style={{ marginBottom: 10 }} />
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Skeleton width={60} height={22} radius={999} />
                        <Skeleton width={90} height={12} />
                      </View>
                    </Card>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        ) : viewMode === 'board' ? (
          <ScrollView
            style={{ flex: 1 }}
            horizontal={!isMobile}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            contentContainerStyle={[styles.columns, { flexDirection: isMobile ? 'column' : 'row' }]}
          >
            {COLUMNS.map((c) => {
              const list = grouped[c.id] || []
              return (
                <View key={c.id} style={[styles.col, isMobile && { width: '100%' }]}>
                  <View style={styles.colHeader}>
                    <Text style={styles.colTitle}>{c.title}</Text>
                    <View style={styles.count}>
                      <Text style={styles.countText}>{list.length}</Text>
                    </View>
                  </View>
                  <View style={{ gap: 12 }}>
                    {list.length ? (
                      list.map((t) => <TodoCard key={String(t.id)} todo={t} onPress={() => setSelectedTodo(t)} />)
                    ) : (
                      <Text style={styles.emptyText}>暂无任务</Text>
                    )}
                  </View>
                </View>
              )
            })}
          </ScrollView>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.listWrap} nestedScrollEnabled>
            {items.length ? (
              <View style={{ gap: 12 }}>
                {items.map((t) => (
                  <TodoCard key={String(t.id)} todo={t} onPress={() => setSelectedTodo(t)} />
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>暂无计划</Text>
            )}
          </ScrollView>
          )}
        </View>

        {selectedTodo ? <TodoDetailModal todo={selectedTodo} visible={!!selectedTodo} onClose={() => setSelectedTodo(null)} /> : null}
      </ScreenTransition>
    </Screen>
  )
}

export default TodosScreen
