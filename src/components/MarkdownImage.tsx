import React, { useMemo, useState } from 'react'
import { Image, ImageStyle, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../context'
import { SkeletonBlock } from './SkeletonBlock'

export type MarkdownImageProps = {
  uri: string
  alt?: string
}

export const MarkdownImage: React.FC<MarkdownImageProps> = ({ uri, alt }) => {
  const { theme } = useTheme()
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const [aspectRatio, setAspectRatio] = useState<number>(16 / 9)

  const styles = useMemo(
    () =>
      StyleSheet.create({
        wrap: {
          borderRadius: theme.tokens.radii.lg,
          overflow: 'hidden',
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.background,
          marginVertical: 10,
        },
        skeleton: {
          position: 'absolute',
          inset: 0,
          borderRadius: 0,
        },
        caption: {
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderTopWidth: theme.id === 'pixel' ? 2 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          color: theme.tokens.colors.textMuted,
          fontSize: 12,
        },
      }),
    [theme],
  )

  const imageStyle: ImageStyle = { width: '100%', height: undefined, aspectRatio }

  return (
    <View style={styles.wrap}>
      <Image
        source={{ uri }}
        style={imageStyle}
        resizeMode="cover"
        onLoad={(e) => {
          const w = e?.nativeEvent?.source?.width
          const h = e?.nativeEvent?.source?.height
          if (typeof w === 'number' && typeof h === 'number' && w > 0 && h > 0) {
            setAspectRatio(w / h)
          }
        }}
        onLoadEnd={() => setLoaded(true)}
        onError={() => {
          setError(true)
          setLoaded(true)
        }}
      />
      {!loaded ? (
        <SkeletonBlock style={styles.skeleton} />
      ) : null}
      {alt ? <Text style={styles.caption}>{error ? `图片加载失败：${alt}` : alt}</Text> : null}
    </View>
  )
}
