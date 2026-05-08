import { Platform } from 'react-native'
import { ensureAndroidPermission, writeMediaPermission } from './permissions'
import { asFilePath } from './fs'

export const saveImageToAlbum = async (localUri: string, fileName: string, mimeType: string): Promise<void> => {
  if (!localUri) return

  const RNBlobUtil = require('react-native-blob-util').default

  if (Platform.OS === 'android') {
    if (Platform.Version <= 28) {
      const ok = await ensureAndroidPermission(writeMediaPermission())
      if (!ok) return
    }
    await RNBlobUtil.MediaCollection.copyToMediaStore(
      { name: fileName, parentFolder: '', mimeType },
      'Image',
      asFilePath(localUri),
    )
    return
  }

  const dirs = RNBlobUtil.fs.dirs
  const dest = `${dirs.DocumentDir}/${fileName}`
  await RNBlobUtil.fs.cp(asFilePath(localUri), dest)
}

