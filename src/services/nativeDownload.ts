import AsyncStorage from '@react-native-async-storage/async-storage'
import RNBlobUtil from 'react-native-blob-util'
import { Platform } from 'react-native'
import { API_BASE_URL, AUTH_TOKEN_KEY } from '../constants'
import type { FileData } from '../types'

const guessMime = (file: FileData): string | undefined => {
  const name = (file.filename || '').toLowerCase()
  if (file.type?.startsWith('video')) return 'video/*'
  if (file.type?.startsWith('image')) return 'image/*'
  if (name.endsWith('.mp4')) return 'video/mp4'
  if (name.endsWith('.mov')) return 'video/quicktime'
  if (name.endsWith('.png')) return 'image/png'
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  if (name.endsWith('.pdf')) return 'application/pdf'
  return undefined
}

export const downloadFile = async (file: FileData): Promise<void> => {
  const run = async () => {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY)
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`

  const url = `${API_BASE_URL}/api/files/${file.id}`
  const mime = guessMime(file)
  const title = file.filename || `file-${file.id}`

  if (Platform.OS === 'android') {
    await RNBlobUtil.config({
      addAndroidDownloads: {
        useDownloadManager: true,
        notification: true,
        mime,
        title,
        description: title,
        mediaScannable: true,
      },
    }).fetch('GET', url, headers)
    return
  }

  const res = await RNBlobUtil.config({ fileCache: true, appendExt: title.split('.').pop() }).fetch('GET', url, headers)
  const path = res.path()
  if (Platform.OS === 'ios') {
    await RNBlobUtil.ios.openDocument(path)
    return
  }
  await RNBlobUtil.android.actionViewIntent(path, mime || 'application/octet-stream')
  }

  try {
    await run()
  } catch (e: any) {
    const msg = String(e?.message || e || '')
    if (msg.includes('getConstants') || msg.includes('null')) {
      throw new Error('原生下载模块未初始化：请重新编译安装 App（Android 执行 android/gradlew clean 后重装）。')
    }
    throw e
  }
}
