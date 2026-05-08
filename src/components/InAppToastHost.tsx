import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../context'
import { inAppToast, type ToastPayload } from '../services/inAppToast'
import { navigate } from '../services/navigation'

export const InAppToastHost: React.FC = () => {
  const { theme } = useTheme()
  const [toast, setToast] = useState<ToastPayload | null>(null)
  const translateY = useRef(new Animated.Value(-30)).current
  const opacity = useRef(new Animated.Value(0)).current
  const timer = useRef<any>(null)

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          paddingTop: 10,
          paddingHorizontal: theme.tokens.spacing.screen,
          zIndex: 9999,
        },
        card: {
          backgroundColor: theme.tokens.colors.card,
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          paddingVertical: 10,
          paddingHorizontal: 12,
          gap: 2,
          ...(theme.effects.card.shadowStyle as any),
        },
        title: { color: theme.tokens.colors.text, fontWeight: '900' },
        message: { color: theme.tokens.colors.textMuted },
      }),
    [theme],
  )

  const hide = () => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -30, duration: 180, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setToast(null)
    })
  }

  const show = (payload: ToastPayload) => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    setToast(payload)
    opacity.setValue(0)
    translateY.setValue(-30)
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start()
    timer.current = setTimeout(hide, 3200)
  }

  useEffect(() => {
    const off = inAppToast.subscribe(show)
    return () => {
      off()
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  if (!toast) return null

  return (
    <Animated.View style={[styles.wrap, { opacity, transform: [{ translateY }] }]} pointerEvents="box-none">
      <Pressable
        onPress={() => {
          const route = toast.routeName
          if (route) {
            navigate(route, toast.params)
          }
          hide()
        }}
      >
        <View style={styles.card}>
          <Text style={styles.title} numberOfLines={1}>
            {toast.title}
          </Text>
          {toast.message ? (
            <Text style={styles.message} numberOfLines={2}>
              {toast.message}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  )
}

