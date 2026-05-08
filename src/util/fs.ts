export const asFilePath = (uri: string): string => {
  if (!uri) return uri
  if (uri.startsWith('file://')) return uri.replace('file://', '')
  return uri
}

export const ensureDir = async (dirPath: string): Promise<void> => {
  const RNBlobUtil = require('react-native-blob-util').default
  const exists = await RNBlobUtil.fs.exists(dirPath)
  if (!exists) await RNBlobUtil.fs.mkdir(dirPath)
}

export const statSize = async (uriOrPath: string): Promise<number | null> => {
  try {
    const RNBlobUtil = require('react-native-blob-util').default
    const stat = await RNBlobUtil.fs.stat(asFilePath(uriOrPath))
    const size = Number(stat?.size)
    return Number.isFinite(size) ? size : null
  } catch {
    return null
  }
}

