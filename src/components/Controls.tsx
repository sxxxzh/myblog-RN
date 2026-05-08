import React, { useMemo } from 'react'
import {
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  TextInputProps,
  TextStyle,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native'
import { useTheme } from '../context'

type ButtonProps = TouchableOpacityProps & { title: string }

export const PrimaryButton: React.FC<ButtonProps> = ({ title, style, disabled, ...props }) => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          backgroundColor: theme.tokens.colors.accent,
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.button.borderWidth,
          borderColor: theme.type === 'custom' && theme.id === 'pixel' ? '#000' : 'transparent',
          paddingVertical: 12,
          paddingHorizontal: 16,
          alignItems: 'center',
          justifyContent: 'center',
          ...(theme.effects.button.shadowStyle as any),
          opacity: disabled ? 0.5 : 1,
        } as ViewStyle,
        text: {
          color: theme.type === 'custom' && theme.id === 'pixel' ? '#fff' : '#fff',
          fontWeight: '800',
          letterSpacing: theme.id === 'pixel' ? 1 : 0.2,
        } as TextStyle,
      }),
    [disabled, theme],
  )

  return (
    <TouchableOpacity {...props} disabled={disabled} style={[styles.root, style]}>
      <Text style={styles.text}>{title}</Text>
    </TouchableOpacity>
  )
}

export const SecondaryButton: React.FC<ButtonProps> = ({ title, style, disabled, ...props }) => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          backgroundColor: theme.tokens.colors.surface,
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.button.borderWidth,
          borderColor: theme.tokens.colors.border,
          paddingVertical: 12,
          paddingHorizontal: 16,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.5 : 1,
        } as ViewStyle,
        text: {
          color: theme.tokens.colors.text,
          fontWeight: '800',
          letterSpacing: theme.id === 'pixel' ? 1 : 0.2,
        } as TextStyle,
      }),
    [disabled, theme],
  )

  return (
    <TouchableOpacity {...props} disabled={disabled} style={[styles.root, style]}>
      <Text style={styles.text}>{title}</Text>
    </TouchableOpacity>
  )
}

export const ThemedInput: React.FC<TextInputProps> = ({ style, placeholderTextColor, ...props }) => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        input: {
          backgroundColor: theme.type === 'dark' ? '#0f1115' : '#ffffff',
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.id === 'pixel' ? 4 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          paddingHorizontal: 14,
          paddingVertical: 12,
          color: theme.tokens.colors.text,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        } as any,
      }),
    [theme],
  )

  return (
    <RNTextInput
      {...props}
      placeholderTextColor={placeholderTextColor ?? theme.tokens.colors.textMuted}
      style={[styles.input, style]}
    />
  )
}

