import React, { useMemo } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { Box } from 'lucide-react-native'
import { useTheme } from '../context'

export const HeaderBrandTitle: React.FC = () => {
  const { theme } = useTheme()
  const styles = useMemo(
    () =>
      StyleSheet.create({
        row: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingVertical: 8 },
        leftIcon: { marginBottom: 1 },
        text: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 18,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        androidLogo: {
          marginLeft: 2,
          width: 18,
          height: 18,
        },
      }),
    [theme],
  )

  return (
    <View style={styles.row}>
      <Box size={22} color={theme.tokens.colors.text} style={styles.leftIcon as any} />
      <Text style={styles.text}>szhAoBlog</Text>
      <Image source={require('../assets/images/android.png')} style={styles.androidLogo} resizeMode="contain" />
    </View>
  )
}
