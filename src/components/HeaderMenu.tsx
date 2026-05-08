import React, { useMemo, useRef, useState } from 'react'
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Menu, X, LogIn, LogOut, Home, Wrench, ListTodo, MessageSquare, MessageCircle } from 'lucide-react-native'
import { useNavigation } from '@react-navigation/native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuth, useTheme } from '../context'
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../version'

const ANIM_MS = 220

export const HeaderMenuButton: React.FC = () => {
  const navigation = useNavigation<any>()
  const { user, logout } = useAuth()
  const { theme, themeId, setThemeId, availableThemes } = useTheme()
  const insets = useSafeAreaInsets()

  const [mounted, setMounted] = useState(false)
  const [open, setOpen] = useState(false)
  const progress = useRef(new Animated.Value(0)).current

  const styles = useMemo(
    () =>
      StyleSheet.create({
        trigger: { paddingHorizontal: 10, paddingVertical: 8 },
        iconWrap: { width: 22, height: 22 },
        overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
        panelWrap: { position: 'absolute', top: 0, left: 0, right: 0 },
        panel: {
          backgroundColor: theme.tokens.colors.card,
          borderBottomLeftRadius: theme.tokens.radii.xl,
          borderBottomRightRadius: theme.tokens.radii.xl,
          borderWidth: theme.effects.card.borderWidth,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          paddingHorizontal: theme.tokens.spacing.screen,
          paddingTop: 12,
          paddingBottom: 18,
          ...(theme.effects.card.shadowStyle as any),
        },
        headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
        titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        title: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 16,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        section: { marginTop: 14 },
        sectionTitle: {
          color: theme.tokens.colors.textMuted,
          fontSize: 12,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          marginBottom: 10,
        },
        item: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: 12,
          paddingHorizontal: 12,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
        itemText: { color: theme.tokens.colors.text, fontWeight: '900' },
        itemHint: { color: theme.tokens.colors.textMuted, fontWeight: '800' },
        userCard: {
          paddingVertical: 12,
          paddingHorizontal: 12,
          borderRadius: theme.tokens.radii.xl,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        },
        avatar: {
          width: 36,
          height: 36,
          borderRadius: 999,
          backgroundColor: theme.type === 'dark' ? '#1f2937' : '#e5e7eb',
          borderWidth: theme.id === 'pixel' ? 2 : 0,
          borderColor: theme.id === 'pixel' ? '#000' : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarText: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        userMetaTitle: { color: theme.tokens.colors.text, fontWeight: '900' },
        userMetaSub: { marginTop: 2, color: theme.tokens.colors.textMuted, fontSize: 12 },
        chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
        chip: {
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 999,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        chipActive: { backgroundColor: theme.tokens.colors.accent, borderColor: theme.tokens.colors.accent },
        chipText: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 12,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        chipTextActive: { color: '#fff' },
        version: {
          marginTop: 14,
          paddingTop: 12,
          borderTopWidth: theme.id === 'pixel' ? 2 : 1,
          borderTopColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
        },
        versionText: {
          color: theme.tokens.colors.textMuted,
          fontSize: 12,
          fontWeight: '800',
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
          textAlign: 'center',
        },
      }),
    [theme],
  )

  const overlayOpacity = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
    [progress],
  )

  const panelOpacity = useMemo(
    () => progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }),
    [progress],
  )

  const panelScaleY = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
    [progress],
  )

  const openMenu = () => {
    setMounted(true)
    setOpen(true)
    progress.setValue(0)
    Animated.parallel([
      Animated.timing(progress, {
        toValue: 1,
        duration: ANIM_MS + 120,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start()
  }

  const closeMenu = () => {
    setOpen(false)
    Animated.parallel([
      Animated.timing(progress, {
        toValue: 0,
        duration: ANIM_MS,
        easing: Easing.bezier(0.7, 0, 0.84, 0),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setMounted(false)
    })
  }

  const go = (route: string, params?: any) => {
    closeMenu()
    navigation.navigate(route, params)
  }

  const openTools = () => {
    go('Tools')
  }

  const onToggle = () => {
    if (open) closeMenu()
    else openMenu()
  }

  const baseThemes = availableThemes.filter((t) => t.id === 'light' || t.id === 'dark')
  const customThemes = availableThemes.filter((t) => t.id !== 'light' && t.id !== 'dark')

  return (
    <>
      <Pressable onPress={onToggle} style={styles.trigger}>
        <View style={styles.iconWrap}>
          <Animated.View
            style={{
              position: 'absolute',
              opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            }}
          >
            <Menu size={22} color={theme.tokens.colors.text} />
          </Animated.View>
          <Animated.View
            style={{
              opacity: progress,
            }}
          >
            <X size={22} color={theme.tokens.colors.text} />
          </Animated.View>
        </View>
      </Pressable>

      {mounted ? (
        <Modal transparent visible onRequestClose={closeMenu} statusBarTranslucent>
          <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
            <Pressable style={{ flex: 1 }} onPress={closeMenu} />
          </Animated.View>

          <Animated.View style={styles.panelWrap} renderToHardwareTextureAndroid shouldRasterizeIOS>
            <SafeAreaView edges={['top']} style={{ backgroundColor: 'transparent' }}>
              <Animated.View
                style={{
                  opacity: panelOpacity,
                  transformOrigin: [0, 0, 0],
                  transform: [{ scaleY: panelScaleY }],
                  overflow: 'hidden',
                }}
              >
                <View style={[styles.panel, { paddingTop: 12 + insets.top }]}> 
              <View style={styles.headerRow}>
                <View style={styles.titleRow}>
                  <Menu size={18} color={theme.tokens.colors.textMuted} />
                  <Text style={styles.title}>菜单</Text>
                </View>
                <Pressable onPress={closeMenu} hitSlop={12}>
                  <X size={20} color={theme.tokens.colors.textMuted} />
                </Pressable>
              </View>

              {user ? (
                <View style={styles.section}>
                  <View style={styles.userCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{(user.name || user.email || '?')[0]?.toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.userMetaTitle} numberOfLines={1}>
                          {user.name || '用户'}
                        </Text>
                        <Text style={styles.userMetaSub} numberOfLines={1}>
                          {user.email}{user.role ? ` · ${user.role}` : ''}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => {
                        closeMenu()
                        logout()
                      }}
                    >
                      <LogOut size={18} color={theme.tokens.colors.danger} />
                    </Pressable>
                  </View>
                </View>
              ) : null}

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>导航</Text>
                <View style={{ gap: 10 }}>
                  <Pressable onPress={() => go('Home')}>
                    <View style={styles.item}>
                      <View style={styles.itemLeft}>
                        <Home size={18} color={theme.tokens.colors.textMuted} />
                        <Text style={styles.itemText}>首页</Text>
                      </View>
                      <Text style={styles.itemHint} />
                    </View>
                  </Pressable>

                  <Pressable onPress={() => go('Todos')}>
                    <View style={styles.item}>
                      <View style={styles.itemLeft}>
                        <ListTodo size={18} color={theme.tokens.colors.textMuted} />
                        <Text style={styles.itemText}>计划</Text>
                      </View>
                      <Text style={styles.itemHint} />
                    </View>
                  </Pressable>

                  <Pressable onPress={() => go('Guestbook')}>
                    <View style={styles.item}>
                      <View style={styles.itemLeft}>
                        <MessageSquare size={18} color={theme.tokens.colors.textMuted} />
                        <Text style={styles.itemText}>留言</Text>
                      </View>
                      <Text style={styles.itemHint} />
                    </View>
                  </Pressable>

                  <Pressable onPress={() => go('ChatHome')}>
                    <View style={styles.item}>
                      <View style={styles.itemLeft}>
                        <MessageCircle size={18} color={theme.tokens.colors.textMuted} />
                        <Text style={styles.itemText}>聊天</Text>
                      </View>
                      <Text style={styles.itemHint} />
                    </View>
                  </Pressable>

                  <Pressable onPress={openTools}>
                    <View style={styles.item}>
                      <View style={styles.itemLeft}>
                        <Wrench size={18} color={theme.tokens.colors.textMuted} />
                        <Text style={styles.itemText}>工具</Text>
                      </View>
                      <Text style={styles.itemHint} />
                    </View>
                  </Pressable>

                  {!user ? (
                    <Pressable onPress={() => go('Login')}>
                      <View style={styles.item}>
                        <View style={styles.itemLeft}>
                          <LogIn size={18} color={theme.tokens.colors.textMuted} />
                          <Text style={styles.itemText}>登录 / 注册</Text>
                        </View>
                        <Text style={styles.itemHint} />
                      </View>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>快速换肤</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  {baseThemes.map((t) => {
                    const active = t.id === themeId
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => {
                          setThemeId(t.id as any)
                          closeMenu()
                        }}
                      >
                        <View style={[styles.chip, active && styles.chipActive]}>
                          <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                            {t.name_zh}
                          </Text>
                        </View>
                      </Pressable>
                    )
                  })}
                  {customThemes.map((t) => {
                    const active = t.id === themeId
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => {
                          setThemeId(t.id as any)
                          closeMenu()
                        }}
                      >
                        <View style={[styles.chip, active && styles.chipActive]}>
                          <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                            {t.name_zh}
                          </Text>
                        </View>
                      </Pressable>
                    )
                  })}
                </ScrollView>
              </View>

              <View style={styles.version}>
                <Text style={styles.versionText}>{`当前版本 v${APP_VERSION_NAME} (${APP_VERSION_CODE})`}</Text>
              </View>
              </View>
              </Animated.View>
            </SafeAreaView>
          </Animated.View>
        </Modal>
      ) : null}
    </>
  )
}
