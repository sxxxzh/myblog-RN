import React, { useMemo } from 'react'
import {
  ImageBackground,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewProps,
  ViewStyle,
} from 'react-native'
import { useTheme } from '../context'

type ScreenProps = ViewProps & {
  variant?: 'default' | 'auth'
  backgroundImage?: ImageSourcePropType
}

export const Screen: React.FC<ScreenProps> = ({ style, variant = 'default', backgroundImage, children, ...props }) => {
  const { theme } = useTheme()
  const img = backgroundImage || (variant === 'auth' ? theme.assets.authBackground : theme.assets.appBackground)
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: theme.tokens.colors.background,
        } as ViewStyle,
        overlay: {
          flex: 1,
          backgroundColor: theme.type === 'dark' ? 'rgba(11,18,32,0.72)' : 'rgba(243,244,246,0.82)',
        } as ViewStyle,
        headerDivider: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: theme.id === 'pixel' ? 3 : theme.effects.card.borderWidth,
          backgroundColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          zIndex: 1000,
          elevation: 10,
        } as ViewStyle,
      }),
    [theme],
  )

  if (img) {
    return (
      <ImageBackground source={img} resizeMode="cover" style={styles.root}>
        <View {...props} style={[styles.overlay, style]}>
          <View pointerEvents="none" style={styles.headerDivider} />
          {children}
        </View>
      </ImageBackground>
    )
  }

  return (
    <View {...props} style={[styles.root, style]}>
      <View pointerEvents="none" style={styles.headerDivider} />
      {children}
    </View>
  )
}

export const Card: React.FC<ViewProps> = ({ style, ...props }) => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          backgroundColor: theme.tokens.colors.card,
          borderRadius: theme.tokens.radii.xl,
          padding: theme.tokens.spacing.card,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          ...(theme.effects.card.shadowStyle as any),
        } as ViewStyle,
      }),
    [theme],
  )
  return <View {...props} style={[styles.root, style]} />
}

export const H1: React.FC<TextProps> = ({ style, ...props }) => {
  const { theme } = useTheme()
  return (
    <Text
      {...props}
      style={[
        {
          fontSize: 26,
          fontWeight: '800',
          color: theme.tokens.colors.text,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
        } as TextStyle,
        style,
      ]}
    />
  )
}

export const P: React.FC<TextProps> = ({ style, ...props }) => {
  const { theme } = useTheme()
  return (
    <Text
      {...props}
      style={[
        {
          fontSize: 14,
          lineHeight: 20,
          color: theme.tokens.colors.textMuted,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        } as TextStyle,
        style,
      ]}
    />
  )
}
