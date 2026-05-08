import React, { useMemo, useState } from 'react'
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { Card } from '../components/Themed'
import { PrimaryButton, SecondaryButton, ThemedInput } from '../components/Controls'
import { useTheme } from '../context'
import { formatBytes } from '../services/format'
import { compressImageApproxOnce, compressImageForUpload, saveImageToAlbum, type UploadableImage } from '../util'
import { ensureAndroidPermission, pickPhotoPermission } from '../util/permissions'

const fileSizeOf = async (uri: string): Promise<number | null> => {
  try {
    const RNBlobUtil = require('react-native-blob-util').default
    const p = uri.startsWith('file://') ? uri.replace('file://', '') : uri
    const stat = await RNBlobUtil.fs.stat(p)
    const size = Number((stat as any)?.size)
    return Number.isFinite(size) ? size : null
  } catch {
    return null
  }
}

const pickOneImage = async (): Promise<{ img: UploadableImage; size: number | null } | null> => {
  const ok = await ensureAndroidPermission(pickPhotoPermission())
  if (!ok) return null

  const picker = require('react-native-image-picker')
  const res = await new Promise<any>((resolve) => {
    picker.launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 }, (r: any) => resolve(r))
  })

  if (res?.didCancel) return null
  if (res?.errorCode) {
    Alert.alert('选择图片失败', res.errorMessage || res.errorCode)
    return null
  }
  const asset = res?.assets?.[0]
  if (!asset?.uri) return null
  const img: UploadableImage = { uri: asset.uri, name: asset.fileName || 'image.jpg', type: asset.type || 'image/jpeg' }
  const size = typeof asset.fileSize === 'number' ? asset.fileSize : await fileSizeOf(asset.uri)
  return { img, size }
}

export type ImageCompressionToolProps = {
  defaultTargetKB?: number
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

const ImageCompressionTool: React.FC<ImageCompressionToolProps> = ({ defaultTargetKB = 20 }) => {
  const { theme } = useTheme()
  const [targetKB, setTargetKB] = useState(String(defaultTargetKB))
  const [mustReachTarget, setMustReachTarget] = useState(true)
  const [original, setOriginal] = useState<UploadableImage | null>(null)
  const [originalSize, setOriginalSize] = useState<number | null>(null)
  const [compressed, setCompressed] = useState<UploadableImage | null>(null)
  const [compressedSize, setCompressedSize] = useState<number | null>(null)
  const [working, setWorking] = useState(false)
  const [viewerUrl, setViewerUrl] = useState('')

  const styles = useMemo(
    () =>
      StyleSheet.create({
        toolTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
        toolTitle: {
          color: theme.tokens.colors.text,
          fontWeight: '900',
          fontSize: 16,
          letterSpacing: theme.id === 'pixel' ? 1 : 0,
          fontFamily: theme.id === 'pixel' ? 'monospace' : undefined,
        },
        webBtn: {
          paddingVertical: 8,
          paddingHorizontal: 10,
          borderRadius: theme.tokens.radii.lg,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
        },
        webText: { color: theme.tokens.colors.textMuted, fontWeight: '900' },
        meta: { marginTop: 6, color: theme.tokens.colors.textMuted, fontWeight: '800' },
        preview: {
          width: '100%',
          borderRadius: theme.tokens.radii.lg,
          borderWidth: 1,
          borderColor: theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.background,
          maxHeight: 420,
        },
        modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center' },
        modalImage: { width: '100%', height: '100%' },
        row: { flexDirection: 'row', gap: 10 },
        label: { color: theme.tokens.colors.textMuted, fontWeight: '800' },
        checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
        checkBox: {
          width: 18,
          height: 18,
          borderRadius: 4,
          borderWidth: theme.id === 'pixel' ? 2 : 1,
          borderColor: theme.id === 'pixel' ? '#000' : theme.tokens.colors.border,
          backgroundColor: theme.tokens.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        checkBoxOn: {
          backgroundColor: theme.tokens.colors.accent,
          borderColor: theme.tokens.colors.accent,
        },
        checkMark: { color: '#fff', fontWeight: '900', fontSize: 12 },
      }),
    [theme],
  )

  const parsedTargetKB = (() => {
    const n = Number(String(targetKB || '').trim())
    if (!Number.isFinite(n)) return null
    return clamp(Math.round(n), 5, 2048)
  })()

  const onSelect = async () => {
    if (working) return
    const picked = await pickOneImage()
    if (!picked) return
    setOriginal(picked.img)
    setOriginalSize(picked.size)
    setCompressed(null)
    setCompressedSize(null)
  }

  const onCompress = async () => {
    if (!original?.uri || working) return
    if (!parsedTargetKB) {
      Alert.alert('请输入目标大小', '例如 20 表示 20KB')
      return
    }
    setWorking(true)
    try {
      const targetBytes = parsedTargetKB * 1024
      const out = mustReachTarget
        ? await compressImageForUpload(original, {
            maxDimension: 1280,
            targetBytes,
            initialQuality: 80,
            minQuality: 35,
            maxAttempts: 10,
          })
        : await compressImageApproxOnce(original, {
            maxDimension: 1280,
            targetBytes,
            initialQuality: 80,
            minQuality: 35,
          })
      setCompressed(out)
      const s = await fileSizeOf(out.uri)
      setCompressedSize(s)

      if (mustReachTarget && s != null && s > targetBytes) {
        Alert.alert('未达到目标', '已进行多次压缩，但仍未压到目标大小以下')
      }
    } catch (e: any) {
      Alert.alert('压缩失败', e?.message || '请稍后重试')
    } finally {
      setWorking(false)
    }
  }

  const onSave = async () => {
    if (!compressed?.uri || working) return
    setWorking(true)
    try {
      await saveImageToAlbum(compressed.uri, compressed.name || 'image.jpg', compressed.type || 'image/jpeg')
      Alert.alert('已保存', '图片已保存到相册')
    } catch {
      Alert.alert('保存失败', '请检查权限或稍后重试')
    } finally {
      setWorking(false)
    }
  }

  const clear = () => {
    setOriginal(null)
    setOriginalSize(null)
    setCompressed(null)
    setCompressedSize(null)
  }

  return (
    <>
      {viewerUrl ? (
        <Modal transparent visible onRequestClose={() => setViewerUrl('')}>
          <Pressable style={styles.modalBackdrop} onPress={() => setViewerUrl('')}>
            <Image source={{ uri: viewerUrl }} style={styles.modalImage} resizeMode="contain" />
          </Pressable>
        </Modal>
      ) : null}

      <Card style={{ gap: 12 } as any}>
        <View style={styles.toolTitleRow}>
          <Text style={styles.toolTitle}>图片压缩</Text>
          <Pressable
            onPress={() => Linking.openURL('https://www.szhaovo.cn/#/tools/image-compression').catch(() => {})}
            hitSlop={12}
          >
            <View style={styles.webBtn}>
              <Text style={styles.webText}>Web</Text>
            </View>
          </Pressable>
        </View>

        <Text style={styles.meta}>最长边 1280 · 目标大小可自定义 · 适合上传前压缩</Text>

        <View style={{ gap: 6 }}>
          <Text style={styles.label}>目标大小（KB）</Text>
          <ThemedInput
            value={targetKB}
            onChangeText={setTargetKB}
            keyboardType="numeric"
            placeholder="例如 20"
            editable={!working}
          />
        </View>

        <Pressable onPress={() => setMustReachTarget((v) => !v)} hitSlop={12}>
          <View style={styles.checkRow}>
            <View style={[styles.checkBox, mustReachTarget && styles.checkBoxOn]}>
              {mustReachTarget ? <Text style={styles.checkMark}>✓</Text> : null}
            </View>
            <Text style={styles.label}>必须压到目标以下（多次压缩）</Text>
          </View>
        </Pressable>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <SecondaryButton title={original ? '更换图片' : '选择图片'} onPress={onSelect} disabled={working} />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton title={working ? '处理中…' : '开始压缩'} onPress={onCompress} disabled={working || !original} />
            </View>
          </View>

        {original ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.label}>原图{originalSize != null ? ` · ${formatBytes(originalSize)}` : ''}</Text>
            <Pressable onPress={() => setViewerUrl(original.uri)}>
              <Image source={{ uri: original.uri }} style={[styles.preview, { aspectRatio: 16 / 9 }]} resizeMode="contain" />
            </Pressable>
          </View>
        ) : null}

        {compressed ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.label}>压缩后{compressedSize != null ? ` · ${formatBytes(compressedSize)}` : ''}</Text>
            <Pressable onPress={() => setViewerUrl(compressed.uri)}>
              <Image source={{ uri: compressed.uri }} style={[styles.preview, { aspectRatio: 16 / 9 }]} resizeMode="contain" />
            </Pressable>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <PrimaryButton title={working ? '保存中…' : '保存到相册'} onPress={onSave} disabled={working} />
              </View>
              <View style={{ flex: 1 }}>
                <SecondaryButton title="清空" onPress={clear} disabled={working} />
              </View>
            </View>
          </View>
        ) : original && !working ? <SecondaryButton title="清空" onPress={clear} /> : null}
      </Card>
    </>
  )
}

export default ImageCompressionTool
