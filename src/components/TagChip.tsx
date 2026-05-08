import React, { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import type { Tag } from '../types'
import { useTheme } from '../context'

export type TagChipProps = {
  tag: Pick<Tag, 'id' | 'name' | 'post_count'>
  active?: boolean
  onPress?: () => void
  showCount?: boolean
  variant?: 'solid' | 'soft'
  shape?: 'pill' | 'button'
}

export const TagChip: React.FC<TagChipProps> = ({
  tag,
  active = false,
  onPress,
  showCount = false,
  variant = 'soft',
  shape = 'pill',
}) => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        chip: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: shape === 'button' ? 10 : 12,
          paddingVertical: shape === 'button' ? 10 : 8,
          borderRadius: shape === 'button' ? theme.tokens.radii.lg : 999,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor:
            variant === 'solid'
              ? theme.tokens.colors.card
              : theme.type === 'dark'
                ? 'rgba(255,255,255,0.05)'
                : 'rgba(0,0,0,0.04)',
        },
        active: {
          backgroundColor: theme.type === 'dark' ? 'rgba(99,102,241,0.25)' : 'rgba(37,99,235,0.14)',
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        name: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 12,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        nameActive: { color: theme.tokens.colors.text },
        countWrap: {
          minWidth: 22,
          height: 18,
          paddingHorizontal: 6,
          borderRadius: 999,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.type === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
          borderWidth: theme.id === 'pixel' ? 1 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
        },
        countWrapActive: { backgroundColor: theme.type === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)' },
        countText: {
          color: theme.tokens.colors.textMuted,
          fontSize: 10,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        countTextActive: { color: '#fff' },
      }),
    [shape, theme, variant],
  )

  const count = typeof tag.post_count === 'number' ? tag.post_count : null
  const content = (
    <View style={[styles.chip, active && styles.active]}>
      <Text style={[styles.name, active && styles.nameActive]} numberOfLines={1}>
        {tag.name}
      </Text>
      {showCount && count != null ? (
        <View style={[styles.countWrap, active && styles.countWrapActive]}>
          <Text style={[styles.countText, active && styles.countTextActive]}>{count}</Text>
        </View>
      ) : null}
    </View>
  )

  if (!onPress) return content
  return <Pressable onPress={onPress}>{content}</Pressable>
}
