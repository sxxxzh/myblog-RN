import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  PermissionsAndroid,
  Pressable,
  RefreshControl,
  Platform,
  Linking,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { api } from '../services/api'
import { useAuth, useTheme } from '../context'
import { Card, Screen } from '../components/Themed'
import { PrimaryButton, ThemedInput } from '../components/Controls'
import { Skeleton } from '../components/Skeleton'
import { ScreenTransition } from '../components/ScreenTransition'
import { GuestbookMessage, GuestbookMessageItem } from '../components/GuestbookMessageItem'
import { compressImageForUpload, type UploadableImage } from '../util'
import { launchImageLibrary } from 'react-native-image-picker'
import RNBlobUtil from 'react-native-blob-util'
import { ImagePlus, X } from 'lucide-react-native'

type GuestbookComposerProps = {
  theme: any
  user: any
  draft: string
  setDraft: (v: string) => void
  selectedImage: UploadableImage | null
  setSelectedImage: (v: UploadableImage | null) => void
  submitting: boolean
  submit: () => void
  pickImage: () => void
  setViewerUrl: (v: string) => void
  hintStyle: any
  formCardStyle: any
}

const GuestbookComposer: React.FC<GuestbookComposerProps> = ({
  theme,
  user,
  draft,
  setDraft,
  selectedImage,
  setSelectedImage,
  submitting,
  submit,
  pickImage,
  setViewerUrl,
  hintStyle,
  formCardStyle,
}) => {
  return (
    <View style={{ gap: 12 }}>
      {user ? (
        <Card style={formCardStyle}>
          <ThemedInput
            placeholder="写下留言…"
            value={draft}
            onChangeText={setDraft}
            editable={!submitting}
            multiline
            style={{ minHeight: 90, textAlignVertical: 'top' }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Pressable onPress={pickImage} disabled={submitting} hitSlop={12}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 4 }}>
                <ImagePlus size={18} color={theme.tokens.colors.textMuted} />
                <Text style={{ color: theme.tokens.colors.textMuted, fontWeight: '800' }}>
                  {selectedImage ? '更换图片' : '选择图片'}
                </Text>
              </View>
            </Pressable>

            {selectedImage ? (
              <Pressable onPress={() => setSelectedImage(null)} disabled={submitting} hitSlop={12}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 4 }}>
                  <X size={18} color={theme.tokens.colors.textMuted} />
                  <Text style={{ color: theme.tokens.colors.textMuted, fontWeight: '800' }}>移除</Text>
                </View>
              </Pressable>
            ) : null}
          </View>

          {selectedImage?.uri ? (
            <Pressable onPress={() => setViewerUrl(selectedImage.uri)}>
              <Image
                source={{ uri: selectedImage.uri }}
                style={{
                  width: '100%',
                  aspectRatio: 16 / 9,
                  borderRadius: theme.tokens.radii.lg,
                  borderWidth: 1,
                  borderColor: theme.tokens.colors.border,
                }}
                resizeMode="contain"
              />
            </Pressable>
          ) : null}

          <PrimaryButton title={submitting ? '发送中…' : '发表留言'} onPress={submit} disabled={submitting} />
        </Card>
      ) : (
        <Card>
          <Text style={hintStyle}>登录后才能留言与回复</Text>
        </Card>
      )}
    </View>
  )
}

const normalizeToNested = (list: any[]): GuestbookMessage[] => {
  if (!Array.isArray(list)) return []
  if (list.some((c) => Array.isArray(c?.replies))) {
    return list as GuestbookMessage[]
  }
  const byId = new Map<string, GuestbookMessage>()
  for (const c of list) {
    byId.set(String(c.id), { ...c, replies: [] })
  }
  const roots: GuestbookMessage[] = []
  for (const node of byId.values()) {
    const pid = node.parent_id == null ? null : String(node.parent_id)
    if (pid && byId.has(pid) && pid !== String(node.id)) {
      ;(byId.get(pid)!.replies as GuestbookMessage[]).push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
}

const GuestbookScreen = () => {
  const { theme } = useTheme()
  const { user } = useAuth()
  const [messages, setMessages] = useState<GuestbookMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [fetchingMore, setFetchingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState<{ page: number; totalPages: number; hasNext?: boolean } | null>(null)
  const [draft, setDraft] = useState('')
  const [selectedImage, setSelectedImage] = useState<UploadableImage | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submitTsRef = useRef<number>(0)
  const submitLockRef = useRef(false)
  const [viewerUrl, setViewerUrl] = useState('')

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
        topBarInner: { paddingHorizontal: theme.tokens.spacing.screen, gap: 6 },
        title: {
          fontSize: 30,
          fontWeight: '900',
          color: theme.tokens.colors.text,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        sub: { marginTop: 6, color: theme.tokens.colors.textMuted },
        formCard: { gap: 10 },
        hint: { color: theme.tokens.colors.textMuted, textAlign: 'center' },
        list: { flexGrow: 1, padding: theme.tokens.spacing.screen, paddingBottom: 24 },
        footerLoading: { paddingVertical: 16 },
        modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center' },
        modalImage: { width: '100%', height: '100%' },
      }),
    [theme],
  )

  const fetchMessages = async (nextPage: number, mode: 'init' | 'refresh' | 'more') => {
    try {
      const res = await api.messages.list(nextPage, 10)
      const items = Array.isArray(res as any) ? (res as any) : Array.isArray((res as any)?.data) ? (res as any).data : []
      const nextPagination = (res as any)?.pagination || null
      if (mode === 'more') {
        setMessages((prev) => prev.concat(items))
      } else {
        setMessages(items)
      }
      setPage(nextPagination?.page || nextPage)
      setPagination({
        page: nextPagination?.page || nextPage,
        totalPages: nextPagination?.totalPages || 1,
        hasNext: nextPagination?.hasNext,
      })
    } catch {
    } finally {
      setLoading(false)
      setRefreshing(false)
      setFetchingMore(false)
    }
  }

  useEffect(() => {
    fetchMessages(1, 'init')
  }, [])

  const onRefresh = () => {
    setRefreshing(true)
    fetchMessages(1, 'refresh')
  }

  const onLoadMore = () => {
    if (loading || refreshing || fetchingMore) return
    const hasNext = typeof pagination?.hasNext === 'boolean' ? pagination.hasNext : pagination ? pagination.page < pagination.totalPages : false
    if (!hasNext) return
    setFetchingMore(true)
    fetchMessages(page + 1, 'more')
  }

  const submit = async () => {
    const content = draft.trim()
    if (!content || submitting) return
    if (!user) return
    const now = Date.now()
    if (submitLockRef.current) return
    submitLockRef.current = true
    if (submitTsRef.current && now - submitTsRef.current < 1500) {
      submitLockRef.current = false
      return
    }
    submitTsRef.current = now
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('content', content)

      if (selectedImage?.uri) {
        const compressed = await compressImageForUpload(selectedImage, {
          maxDimension: 1280,
          targetBytes: 20 * 1024,
          initialQuality: 80,
          minQuality: 35,
          maxAttempts: 8,
        })

        const path = String(compressed.uri || '')
        try {
          const stat = await RNBlobUtil.fs.stat(path.startsWith('file://') ? path.replace('file://', '') : path)
          const size = Number((stat as any)?.size)
          if (Number.isFinite(size) && size > 10 * 1024 * 1024) {
            setSubmitting(false)
            submitLockRef.current = false
            return
          }
        } catch {
        }

        fd.append(
          'image',
          {
            uri: compressed.uri,
            name: compressed.name || 'image.jpg',
            type: compressed.type || 'image/jpeg',
          } as any,
        )
      }

      await api.messages.create(fd)
      setDraft('')
      setSelectedImage(null)
      setLoading(true)
      await fetchMessages(1, 'init')
    } finally {
      setSubmitting(false)
      submitLockRef.current = false
    }
  }

  const pickImage = async () => {
    if (submitting) return
    try {
      if (Platform.OS === 'android') {
        const perm = Platform.Version >= 33 ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
        const has = await PermissionsAndroid.check(perm)
        if (!has) {
          const granted = await PermissionsAndroid.request(perm)
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
              Alert.alert('需要权限', '相册权限已被禁止，请到设置中开启', [
                { text: '取消', style: 'cancel' },
                { text: '去设置', onPress: () => Linking.openSettings().catch(() => {}) },
              ])
            } else {
              Alert.alert('需要权限', '未授予相册权限，无法选择图片')
            }
            return
          }
        }
      }

      const res = await new Promise<any>((resolve) => {
        launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 }, (r) => resolve(r))
      })

      if (res?.didCancel) return
      if (res?.errorCode) {
        Alert.alert('选择图片失败', res.errorMessage || res.errorCode)
        return
      }

      const asset = res?.assets?.[0]
      if (!asset?.uri) return
      setSelectedImage({
        uri: asset.uri,
        name: asset.fileName || 'image.jpg',
        type: asset.type || 'image/jpeg',
      })
    } catch (e: any) {
      Alert.alert('选择图片失败', e?.message || '请重试')
    }
  }

  const reply = async (parentId: string, content: string) => {
    if (!user) return
    const fd = new FormData()
    fd.append('content', content)
    fd.append('parent_id', parentId)
    await api.messages.create(fd)
    setLoading(true)
    await fetchMessages(1, 'init')
  }

  const del = async (id: string) => {
    await api.messages.delete(id)
    setLoading(true)
    await fetchMessages(1, 'init')
  }

  const nestedMessages = useMemo(() => normalizeToNested(messages as any[]), [messages])
  const isAdmin = user?.role === 'admin'

  return (
    <Screen>
      <ScreenTransition>
        <View style={styles.topBar}>
          <View style={styles.topBarInner}>
            <Text style={styles.title}>留言</Text>
          </View>
        </View>

        {viewerUrl ? (
          <Modal transparent visible onRequestClose={() => setViewerUrl('')}>
            <Pressable style={styles.modalBackdrop} onPress={() => setViewerUrl('')}>
              <Image source={{ uri: viewerUrl }} style={styles.modalImage} resizeMode="contain" />
            </Pressable>
          </Modal>
        ) : null}

        <FlatList
          data={nestedMessages}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          onEndReachedThreshold={0.4}
          onEndReached={onLoadMore}
          ItemSeparatorComponent={() => <View style={{ height: theme.tokens.spacing.gap }} />}
          renderItem={({ item }) => (
            <GuestbookMessageItem
              message={item}
              currentUserId={user?.id}
              isAdmin={isAdmin}
              onReply={reply}
              onDelete={del}
              onViewImage={(url) => setViewerUrl(url)}
            />
          )}
          ListHeaderComponent={
            <View>
              <GuestbookComposer
                theme={theme}
                user={user}
                draft={draft}
                setDraft={setDraft}
                selectedImage={selectedImage}
                setSelectedImage={setSelectedImage}
                submitting={submitting}
                submit={submit}
                pickImage={pickImage}
                setViewerUrl={setViewerUrl}
                hintStyle={styles.hint}
                formCardStyle={styles.formCard as any}
              />
              <View style={{ height: theme.tokens.spacing.gap }} />
            </View>
          }
          ListEmptyComponent={() => {
            if (loading) {
              return (
                <View style={{ gap: theme.tokens.spacing.gap, marginTop: 12 }}>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Card key={i}>
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Skeleton width={32} height={32} radius={999} />
                        <View style={{ flex: 1, gap: 8 }}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Skeleton width={120} height={12} />
                            <Skeleton width={80} height={10} />
                          </View>
                          <Skeleton width={'96%'} height={12} />
                          <Skeleton width={'88%'} height={12} />
                        </View>
                      </View>
                    </Card>
                  ))}
                </View>
              )
            }
            return (
              <View style={{ marginTop: 12 }}>
                <Card>
                  <Text style={styles.hint}>暂无留言</Text>
                </Card>
              </View>
            )
          }}
          ListFooterComponent={
            fetchingMore ? (
              <View style={styles.footerLoading}>
                <ActivityIndicator />
              </View>
            ) : null
          }
        />
      </ScreenTransition>
    </Screen>
  )
}

export default GuestbookScreen
