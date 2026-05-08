import React, { useEffect, useMemo, useRef } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../context'
import type { Tag } from '../types'
import { TagChip } from './TagChip'

export type PostCardProps = {
  title: string
  excerpt: string
  createdAtLabel: string
  authorName: string
  tags?: Tag[]
  onPress: () => void
  delayMs?: number
}

export const PostCard: React.FC<PostCardProps> = ({ title, createdAtLabel, authorName, tags, excerpt, onPress, delayMs = 0 }) => {
  const { theme } = useTheme()
  const opacity = useRef(new Animated.Value(0)).current
  const translateY = useRef(new Animated.Value(8)).current

  useEffect(() => {
    const t = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, delay: delayMs, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 220, delay: delayMs, useNativeDriver: true }),
    ])
    t.start()
    return () => {
      opacity.stopAnimation()
      translateY.stopAnimation()
    }
  }, [delayMs, opacity, translateY])

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.tokens.colors.card,
          borderRadius: theme.tokens.radii.xl,
          padding: theme.tokens.spacing.card,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          ...(theme.effects.card.shadowStyle as any),
        },
        pressedPixel: {
          transform: [{ translateX: 2 }, { translateY: 2 }],
          shadowOpacity: 0,
          shadowRadius: 0,
          shadowOffset: { width: 0, height: 0 },
          elevation: 0,
        },
        pressedFunky: {
          transform: [{ translateY: 1 }],
          shadowOpacity: 0.25,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 4 },
          elevation: 4,
        },
        pressedDefault: {
          transform: [{ translateY: 1 }],
          shadowOpacity: 0.04,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 4 },
          elevation: 1,
        },
        date: {
          fontSize: 12,
          fontWeight: '900',
          textTransform: 'uppercase',
          letterSpacing: theme.id === 'pixel' ? 1 : 0.8,
          color: theme.tokens.colors.textMuted,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          marginBottom: 10,
        },
        title: {
          fontSize: 22,
          fontWeight: '900',
          marginBottom: 10,
          color: theme.tokens.colors.text,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
        excerpt: {
          fontSize: 14,
          color: theme.tokens.colors.text,
          lineHeight: 20,
          opacity: 0.9,
        },
        footer: { marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
        author: { color: theme.tokens.colors.textMuted, fontWeight: '800' },
        read: { color: theme.tokens.colors.text, fontWeight: '900' },
      }),
    [theme],
  )

  const pressedStyle = theme.id === 'pixel' ? styles.pressedPixel : styles.pressedDefault

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ marginBottom: theme.tokens.spacing.gap }, pressed && pressedStyle]}>
      <Animated.View style={[styles.card, { opacity, transform: [{ translateY }] }]}>
        <Text style={styles.date}>{createdAtLabel}</Text>
        <Text style={styles.title}>{title}</Text>
        {tags?.length ? (
          <View style={styles.tagsRow}>
            {tags.map((t) => (
              <TagChip key={t.id} tag={t} />
            ))}
          </View>
        ) : null}
        <Text numberOfLines={3} style={styles.excerpt}>
          {excerpt}
        </Text>

        <View style={styles.footer}>
          <Text style={styles.author}>{authorName}</Text>
          <Text style={styles.read}>阅读</Text>
        </View>
      </Animated.View>
    </Pressable>
  )
}
