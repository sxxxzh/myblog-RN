import { asFilePath, statSize } from './fs'

export type UploadableImage = {
  uri: string
  name?: string
  type?: string
}

export type CompressImageOptions = {
  maxDimension?: number
  targetBytes?: number
  initialQuality?: number
  minQuality?: number
  maxAttempts?: number
}

export type CompressApproxOptions = {
  maxDimension?: number
  targetBytes?: number
  initialQuality?: number
  minQuality?: number
}

const guessMime = (nameOrUri?: string): string => {
  const s = (nameOrUri || '').toLowerCase()
  if (s.endsWith('.png')) return 'image/png'
  if (s.endsWith('.webp')) return 'image/webp'
  if (s.endsWith('.heic') || s.endsWith('.heif')) return 'image/heic'
  return 'image/jpeg'
}

const guessExt = (mime?: string): string => {
  const m = (mime || '').toLowerCase()
  if (m.includes('png')) return '.png'
  if (m.includes('webp')) return '.webp'
  if (m.includes('heic') || m.includes('heif')) return '.heic'
  return '.jpg'
}

const stripExt = (name: string): string => name.replace(/\.[^.]+$/, '')

export const compressImageForUpload = async (
  input: UploadableImage,
  options: CompressImageOptions = {},
): Promise<UploadableImage> => {
  const uri = String(input?.uri || '')
  if (!uri) return input
  if (uri.startsWith('http://') || uri.startsWith('https://')) return input

  const maxDimension = options.maxDimension ?? 1280
  const targetBytes = options.targetBytes ?? 200 * 1024
  const initialQuality = options.initialQuality ?? 80
  const minQuality = options.minQuality ?? 50
  const maxAttempts = options.maxAttempts ?? 5

  const baseType = input.type || guessMime(input.name || uri)
  const ext = guessExt(baseType)
  const outputName = input.name ? `${stripExt(input.name)}${ext}` : `image${ext}`

  let dimension = maxDimension
  let quality = initialQuality
  let best: UploadableImage | null = null
  let bestSize = Number.POSITIVE_INFINITY

  let current: UploadableImage = input
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const format = ext === '.png' ? 'PNG' : 'JPEG'
      const ImageResizer = require('@bam.tech/react-native-image-resizer').default
      const out = await ImageResizer.createResizedImage(current.uri, dimension, dimension, format, quality, 0)
      const outUri = String((out as any)?.uri || (out as any)?.path || '')

      const s = await statSize(outUri)
      const size = s != null && s > 0 ? s : Number.POSITIVE_INFINITY

      if (size < bestSize) {
        bestSize = size
        best = { uri: outUri, name: outputName, type: format === 'PNG' ? 'image/png' : 'image/jpeg' }
      }

      if (Number.isFinite(size) && size <= targetBytes) {
        return { uri: outUri, name: outputName, type: format === 'PNG' ? 'image/png' : 'image/jpeg' }
      }

      current = { uri: outUri, name: outputName, type: format === 'PNG' ? 'image/png' : 'image/jpeg' }
    } catch {
    }

    dimension = Math.max(320, Math.round(dimension * 0.82))
    quality = Math.max(minQuality, quality - 10)
  }

  return best || input
}

export const compressImageApproxOnce = async (
  input: UploadableImage,
  options: CompressApproxOptions = {},
): Promise<UploadableImage> => {
  const uri = String(input?.uri || '')
  if (!uri) return input
  if (uri.startsWith('http://') || uri.startsWith('https://')) return input

  const maxDimension = options.maxDimension ?? 1280
  const targetBytes = options.targetBytes ?? 200 * 1024
  const initialQuality = options.initialQuality ?? 80
  const minQuality = options.minQuality ?? 35

  const baseType = input.type || guessMime(input.name || uri)
  const ext = guessExt(baseType)
  const outputName = input.name ? `${stripExt(input.name)}${ext}` : `image${ext}`

  const originalSize = await statSize(uri)
  const computed = originalSize && originalSize > 0 ? Math.round(initialQuality * (targetBytes / originalSize)) : initialQuality
  const quality = Math.max(minQuality, Math.min(initialQuality, computed))

  const format = ext === '.png' ? 'PNG' : 'JPEG'
  const ImageResizer = require('@bam.tech/react-native-image-resizer').default
  const out = await ImageResizer.createResizedImage(uri, maxDimension, maxDimension, format, quality, 0)
  const outUri = String((out as any)?.uri || (out as any)?.path || '')
  return { uri: outUri, name: outputName, type: format === 'PNG' ? 'image/png' : 'image/jpeg' }
}
