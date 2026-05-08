import React, { useMemo, useState } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Screen } from '../components/Themed'
import { ScreenTransition } from '../components/ScreenTransition'
import { useTheme } from '../context'
import { ChevronDown, ChevronUp, Globe, Zap } from 'lucide-react-native'

const TOOLS_WEB_URL = 'https://www.szhaovo.cn/#/tools'

const ToolsScreen = () => {
  const { theme } = useTheme()
  const [imageToolExpanded, setImageToolExpanded] = useState(false)
  const [ImageTool, setImageTool] = useState<null | React.ComponentType<any>>(null)

  const styles = useMemo(
    () =>
      StyleSheet.create({
        topBar: {
          marginTop: 0,
          paddingVertical: 10,
          backgroundColor: theme.tokens.colors.card,
          borderTopWidth: theme.id === 'pixel' ? 3 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          borderBottomWidth: theme.id === 'pixel' ? 3 : 1,
          borderBottomColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        topBarRow: {
          paddingHorizontal: theme.tokens.spacing.screen,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        },
        title: {
          fontSize: 30,
          fontWeight: '900',
          color: theme.tokens.colors.text,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        iconBtn: {
          padding: 10,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        container: { flexGrow: 1, padding: theme.tokens.spacing.screen, paddingBottom: 24, gap: 12 },
        accordion: {
          backgroundColor: theme.tokens.colors.card,
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          overflow: 'hidden',
          ...(theme.effects.card.shadowStyle as any),
        },
        accordionHeader: {
          paddingHorizontal: 14,
          paddingVertical: 14,
          backgroundColor: theme.tokens.colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
        headerText: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        body: { padding: 12 },
        loadingText: { color: theme.tokens.colors.textMuted, fontWeight: '800', textAlign: 'center', paddingVertical: 8 },
      }),
    [theme],
  )

  const openWeb = () => Linking.openURL(TOOLS_WEB_URL).catch(() => {})

  const ensureImageToolLoaded = async () => {
    if (ImageTool) return
    const mod = require('../tools/ImageCompressionTool')
    setImageTool(() => mod.default || mod)
  }

  const toggleImageTool = () => {
    setImageToolExpanded((v) => {
      const next = !v
      if (next) void ensureImageToolLoaded()
      return next
    })
  }

  return (
    <Screen>
      <ScreenTransition>
        <View style={styles.topBar}>
          <View style={styles.topBarRow}>
            <Text style={styles.title}>工具</Text>
            <Pressable onPress={openWeb} hitSlop={12}>
              <View style={styles.iconBtn}>
                <Globe size={18} color={theme.tokens.colors.textMuted} />
              </View>
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.accordion}>
            <Pressable onPress={toggleImageTool}>
              <View style={styles.accordionHeader}>
                <View style={styles.headerLeft}>
                  <Zap size={18} color={theme.tokens.colors.textMuted} />
                  <Text style={styles.headerText}>图片压缩</Text>
                </View>
                {imageToolExpanded ? (
                  <ChevronUp size={18} color={theme.tokens.colors.textMuted} />
                ) : (
                  <ChevronDown size={18} color={theme.tokens.colors.textMuted} />
                )}
              </View>
            </Pressable>

            {imageToolExpanded ? (
              <View style={styles.body}>
                {ImageTool ? <ImageTool /> : <Text style={styles.loadingText}>加载中…</Text>}
              </View>
            ) : null}
          </View>
        </ScrollView>
      </ScreenTransition>
    </Screen>
  )
}

export default ToolsScreen
