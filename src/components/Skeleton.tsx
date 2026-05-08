import React, { useEffect, useMemo, useRef } from 'react'
import { Animated, StyleSheet, View, ViewProps } from 'react-native'
import { useTheme } from '../context'

export type SkeletonProps = ViewProps & {
  width?: number | `${number}%`
  height?: number
  radius?: number
}

export const Skeleton: React.FC<SkeletonProps> = ({ width = '100%', height = 12, radius = 8, style, ...props }) => {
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
        block: {
          width,
          height,
          borderRadius: radius,
          backgroundColor: theme.type === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
        },
      }),
    [height, radius, theme.type, width],
  )

  return <Animated.View {...props} style={[styles.block, { opacity }, style]} />
}
