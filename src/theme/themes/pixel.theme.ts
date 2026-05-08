import { ThemeDefinition } from '../../types'

const pixel: Partial<ThemeDefinition> = {
  classes: {
    body: 'bg-[#f0f0f0] text-black font-mono',
    navbar: 'bg-white border-b-4 border-black sticky top-0 z-50 py-3 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]',
    card: 'bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all',
    buttonPrimary: 'bg-[#ff0055] hover:bg-[#d40047] text-white font-bold py-2 px-6 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-[2px] active:shadow-none uppercase tracking-wide',
    buttonSecondary: 'bg-[#00ccff] hover:bg-[#00b0db] text-black font-bold py-2 px-6 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-[2px] active:shadow-none uppercase tracking-wide',
    input: 'w-full bg-white border-4 border-black px-4 py-2 font-mono focus:bg-yellow-100 focus:outline-none focus:ring-2 focus:ring-black',
    textPrimary: 'text-black uppercase tracking-tight',
    textSecondary: 'text-gray-700',
    border: 'border-black border-4',
    tagChip: 'text-xs px-2 py-0.5 border-2 border-black rounded bg-yellow-200 text-black font-bold',
    contentInset: 'px-3 md:px-4',
    sectionHeader: 'border-4 border-black p-2 rounded-md',
    tagButton: 'bg-white hover:bg-yellow-100 text-black font-bold px-3 py-1 rounded-md border-2 border-black transition-all',
    ctaBanner: 'bg-white border-4 border-black p-4 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] rounded-xl',
    ctaTitle: 'uppercase tracking-wide text-center',
    ctaButton: 'inline-flex items-center justify-center bg-black text-white font-bold py-2 px-6 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:-translate-y-[2px] hover:shadow-none active:translate-y-[2px] active:shadow-none',
    ctaCard: 'bg-white border-4 border-black p-4 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]',
    ctaDesc: 'text-sm opacity-80 text-center',
    tagsCardMarginTop: 'mt-3',
  },
  tokens: {
    vars: {
      accent: '#ff0055',
      accentHover: '#d40047',
      surface: '#ffffff',
      text: '#000000',
    },
    radii: { xl: '0' },
    shadows: { card: 'none' },
    transitions: { fast: '0ms' },
  },
  assets: {
    authBackgroundUrl: '/images/background_1.png',
  },
}

export default pixel

