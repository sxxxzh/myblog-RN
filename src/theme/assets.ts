import type { ImageSourcePropType } from 'react-native'
import type { ThemeId } from './themeSdk'

export type ThemeAssetsRuntime = {
  appBackground?: ImageSourcePropType
  authBackground?: ImageSourcePropType
  profilePlaceholder?: ImageSourcePropType
}

const background0 = require('../assets/images/background_0.jpg')
const background1 = require('../assets/images/background_1.png')
const profile = require('../assets/images/Profile.png')

export const getThemeAssets = (id: ThemeId): ThemeAssetsRuntime => {
  switch (id) {
    case 'pixel':
      return { appBackground: background1, authBackground: background1, profilePlaceholder: profile }
    case 'dark':
      return { appBackground: background0, authBackground: background0, profilePlaceholder: profile }
    case 'light':
    default:
      return { appBackground: background0, authBackground: background0, profilePlaceholder: profile }
  }
}
