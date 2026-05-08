import { PermissionsAndroid, Platform, type Permission } from 'react-native'

export const ensureAndroidPermission = async (permission?: Permission | null): Promise<boolean> => {
  if (Platform.OS !== 'android') return true
  if (!permission) return true
  const has = await PermissionsAndroid.check(permission)
  if (has) return true
  const res = await PermissionsAndroid.request(permission)
  return res === PermissionsAndroid.RESULTS.GRANTED
}

export const pickPhotoPermission = (): Permission | null => {
  if (Platform.OS !== 'android') return null
  return Platform.Version >= 33
    ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
    : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
}

export const writeMediaPermission = (): Permission | null => {
  if (Platform.OS !== 'android') return null
  return PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
}
