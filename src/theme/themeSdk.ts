import AsyncStorage from '@react-native-async-storage/async-storage'
import { THEME_STORAGE_KEY } from '../constants'
import { ThemeDefinition } from '../types'
import { getThemeAssets, ThemeAssetsRuntime } from './assets'
import pixel from './themes/pixel.theme'

export type ThemeId = 'light' | 'dark' | 'pixel'

export type ThemeRuntime = {
  id: ThemeId
  name_zh: string
  name_en?: string
  type: 'light' | 'dark' | 'custom'
  recommendation?: number
  author?: string
  assets: ThemeAssetsRuntime
  tokens: {
    vars: Record<string, string>
    radii: {
      xl: number
      lg: number
      md: number
      sm: number
    }
    spacing: {
      screen: number
      card: number
      gap: number
    }
    colors: {
      background: string
      surface: string
      card: string
      text: string
      textMuted: string
      border: string
      accent: string
      accentHover: string
      danger: string
    }
  }
  effects: {
    card: {
      borderWidth: number
      shadowStyle: {
        shadowColor?: string
        shadowOpacity?: number
        shadowRadius?: number
        shadowOffset?: { width: number; height: number }
        elevation?: number
      }
    }
    button: {
      borderWidth: number
      shadowStyle: {
        shadowColor?: string
        shadowOpacity?: number
        shadowRadius?: number
        shadowOffset?: { width: number; height: number }
        elevation?: number
      }
    }
  }
}

const parseSize = (v: unknown, fallback: number): number => {
  if (typeof v !== 'string') return fallback
  const s = v.trim().toLowerCase()
  if (s === '0') return 0
  if (s.endsWith('rem')) {
    const n = Number(s.slice(0, -3))
    return Number.isFinite(n) ? Math.round(n * 16) : fallback
  }
  if (s.endsWith('px')) {
    const n = Number(s.slice(0, -2))
    return Number.isFinite(n) ? Math.round(n) : fallback
  }
  const n = Number(s)
  return Number.isFinite(n) ? Math.round(n) : fallback
}

const baseLight: ThemeDefinition = {
  id: 'light',
  name_zh: '现代浅色',
  name_en: 'Modern Light',
  type: 'light',
  recommendation: 5,
  classes: {
    body: 'bg-gray-50 text-gray-900',
    navbar: 'bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50',
    card: 'bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100',
    buttonPrimary: 'bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-xl transition-colors shadow-sm',
    buttonSecondary: 'bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2 px-4 rounded-xl transition-colors',
    input: 'w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all',
    textPrimary: 'text-gray-900',
    textSecondary: 'text-gray-500',
    border: 'border-gray-200',
    tagChip: 'text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium',
    contentInset: 'px-0',
    sectionHeader: 'border-b border-gray-200 pb-2',
    tagButton: 'bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-1 rounded-md transition-all',
    ctaBanner: 'rounded-2xl p-6 bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 shadow-sm',
    ctaTitle: 'text-xl font-extrabold',
    ctaButton: 'inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold shadow-sm hover:bg-blue-700 transition',
    ctaCard: 'rounded-2xl p-6 bg-gradient-to-br from-sky-50 to-pink-50 border border-gray-200 text-center shadow',
    ctaDesc: 'text-sm opacity-80',
    tagsCardMarginTop: 'mt-2',
  },
  tokens: {
    vars: {
      accent: '#2563eb',
      accentHover: '#1d4ed8',
      surface: '#ffffff',
      text: '#111827',
    },
    radii: { xl: '1rem' },
    shadows: { card: '0 1px 2px rgba(0,0,0,0.06)' },
    transitions: { fast: '150ms ease' },
  },
}

const baseDark: ThemeDefinition = {
  id: 'dark',
  name_zh: '赛博深色',
  name_en: 'Cyber Dark',
  type: 'dark',
  recommendation: 5,
  classes: {
    body: 'bg-slate-900 text-slate-100',
    navbar: 'bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50',
    card: 'bg-slate-800 rounded-2xl shadow-lg border border-slate-700 hover:border-blue-500/30 transition-all',
    buttonPrimary: 'bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 px-4 rounded-xl transition-colors shadow-lg shadow-indigo-500/20',
    buttonSecondary: 'bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium py-2 px-4 rounded-xl transition-colors',
    input: 'w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all',
    textPrimary: 'text-slate-100',
    textSecondary: 'text-slate-400',
    border: 'border-slate-700',
    tagChip: 'text-xs px-2 py-0.5 rounded-full bg-blue-900 text-blue-200 font-medium',
    contentInset: 'px-0',
    sectionHeader: 'border-b border-slate-700 pb-2',
    tagButton: 'bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium px-3 py-1 rounded-md transition-all',
    ctaBanner: 'rounded-2xl p-6 bg-gradient-to-r from-indigo-900/30 to-emerald-900/30 border border-slate-700 shadow',
    ctaTitle: 'text-xl font-extrabold',
    ctaButton: 'inline-flex items-center px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition',
    ctaCard: 'rounded-2xl p-6 bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-700 text-center shadow',
    ctaDesc: 'text-sm text-slate-300 opacity-80',
    tagsCardMarginTop: 'mt-2',
  },
  tokens: {
    vars: {
      accent: '#6366f1',
      accentHover: '#4f46e5',
      surface: '#0f172a',
      text: '#e5e7eb',
    },
    radii: { xl: '1rem' },
    shadows: { card: '0 2px 8px rgba(0,0,0,0.25)' },
    transitions: { fast: '150ms ease' },
  },
}

const registry: Record<ThemeId, ThemeDefinition> = {
  light: baseLight,
  dark: baseDark,
  pixel: {
    ...baseLight,
    id: 'pixel',
    name_zh: '像素复古',
    name_en: 'Retro Pixel',
    type: 'custom',
    recommendation: 3,
    ...pixel,
  } as ThemeDefinition,
}

export const listThemes = (): ThemeRuntime[] => {
  return Object.keys(registry)
    .map((k) => toRuntime(k as ThemeId))
    .sort((a, b) => (b.recommendation ?? 0) - (a.recommendation ?? 0) || a.id.localeCompare(b.id))
}

export const getThemeRuntime = (id: ThemeId): ThemeRuntime => toRuntime(id)

const toRuntime = (id: ThemeId): ThemeRuntime => {
  const def = registry[id] || registry.light
  const vars = def.tokens?.vars || {}
  const accent = vars.accent || (def.type === 'dark' ? '#6366f1' : '#2563eb')
  const accentHover = vars.accentHover || accent
  const surface = vars.surface || (def.type === 'dark' ? '#0f172a' : '#ffffff')
  const text = vars.text || (def.type === 'dark' ? '#e5e7eb' : '#111827')
  const radiiXl = parseSize(def.tokens?.radii?.xl, 16)
  const assets = getThemeAssets(id)
  const colors = {
    background: def.type === 'dark' ? '#0b1220' : '#f3f4f6',
    surface,
    card: def.type === 'dark' ? '#111827' : '#ffffff',
    text,
    textMuted: def.type === 'dark' ? '#9ca3af' : '#6b7280',
    border: def.type === 'dark' ? '#1f2937' : '#e5e7eb',
    accent,
    accentHover,
    danger: '#ef4444',
  }

  const effects = (() => {
    switch (id) {
      case 'pixel':
        return {
          card: {
            borderWidth: 4,
            shadowStyle: {
              shadowColor: '#000000',
              shadowOpacity: 1,
              shadowRadius: 0,
              shadowOffset: { width: 8, height: 8 },
              elevation: 8,
            },
          },
          button: {
            borderWidth: 4,
            shadowStyle: {
              shadowColor: '#000000',
              shadowOpacity: 1,
              shadowRadius: 0,
              shadowOffset: { width: 4, height: 4 },
              elevation: 6,
            },
          },
        }
      case 'dark':
        return {
          card: {
            borderWidth: 1,
            shadowStyle: {
              shadowColor: '#000000',
              shadowOpacity: 0.35,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 10 },
              elevation: 10,
            },
          },
          button: {
            borderWidth: 1,
            shadowStyle: {
              shadowColor: accent,
              shadowOpacity: 0.25,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 10 },
              elevation: 8,
            },
          },
        }
      case 'light':
      default:
        return {
          card: {
            borderWidth: 1,
            shadowStyle: {
              shadowColor: '#000000',
              shadowOpacity: 0.06,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 6 },
              elevation: 2,
            },
          },
          button: {
            borderWidth: 1,
            shadowStyle: {
              shadowColor: accent,
              shadowOpacity: 0.15,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 8 },
              elevation: 4,
            },
          },
        }
    }
  })()

  return {
    id,
    name_zh: def.name_zh,
    name_en: def.name_en,
    type: def.type,
    recommendation: def.recommendation,
    author: def.author,
    assets,
    tokens: {
      vars: { ...vars, accent, accentHover, surface, text },
      radii: { xl: radiiXl, lg: Math.max(12, Math.round(radiiXl * 0.9)), md: 12, sm: 10 },
      spacing: {
        screen: def.type === 'custom' && id === 'pixel' ? 14 : 16,
        card: def.type === 'custom' && id === 'pixel' ? 14 : 16,
        gap: 12,
      },
      colors,
    },
    effects,
  }
}

export const loadSavedThemeId = async (): Promise<ThemeId> => {
  const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY)
  const id = (saved || 'light') as ThemeId
  return registry[id] ? id : 'light'
}

export const saveThemeId = async (id: ThemeId): Promise<void> => {
  await AsyncStorage.setItem(THEME_STORAGE_KEY, id)
}
