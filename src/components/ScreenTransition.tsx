import React, { useCallback, useMemo, useRef } from 'react'
import { Animated, Easing, StyleSheet, ViewProps } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'

export type ScreenTransitionProps = ViewProps & {
  children: React.ReactNode
}

export const ScreenTransition: React.FC<ScreenTransitionProps> = ({ style, children, ...props }) => {
  const opacity = useRef(new Animated.Value(0)).current
  const translateY = useRef(new Animated.Value(26)).current
  const scale = useRef(new Animated.Value(0.94)).current

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1 },
      }),
    [],
  )

  useFocusEffect(
    useCallback(() => {
      opacity.stopAnimation()
      translateY.stopAnimation()
      scale.stopAnimation()

      opacity.setValue(0)
      translateY.setValue(26)
      scale.setValue(0.94)

      const anim = Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ])

      anim.start()

      return () => {
        anim.stop()
      }
    }, [opacity, scale, translateY]),
  )

  return (
    <Animated.View
      {...props}
      style={[
        styles.root,
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  )
}
