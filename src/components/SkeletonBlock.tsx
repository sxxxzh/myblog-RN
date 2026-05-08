import React, { useEffect, useMemo, useRef } from 'react'
import { Animated, StyleSheet, ViewProps } from 'react-native'
import { useTheme } from '../context'

export type SkeletonBlockProps = ViewProps

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({ style, ...props }) => {
  const { theme } = useTheme()
  const opacity = useRef(new Animated.Value(0.55)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [opacity])

  const styles = useMemo(
    () =>
      StyleSheet.create({
        base: {
          backgroundColor: theme.type === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
        },
      }),
    [theme.type],
  )

  return <Animated.View {...props} style={[styles.base, { opacity }, style]} />
}

