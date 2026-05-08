export const formatBytes = (bytes: unknown): string => {
  const n = typeof bytes === 'number' ? bytes : typeof bytes === 'string' ? Number(bytes) : NaN
  if (!Number.isFinite(n) || n < 0) return ''
  if (n < 1024) return `${Math.round(n)}B`
  const kb = n / 1024
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)}KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(mb < 10 ? 1 : 0)}MB`
  const gb = mb / 1024
  return `${gb.toFixed(gb < 10 ? 1 : 0)}GB`
}

export const parseDateSafe = (value: unknown): Date | null => {
  if (value == null) return null

  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null

  if (typeof value === 'number') {
    const ms = value < 1e12 ? value * 1000 : value
    const d = new Date(ms)
    return Number.isFinite(d.getTime()) ? d : null
  }

  if (typeof value === 'string') {
    const s = value.trim()
    if (!s) return null
    if (/^\d+$/.test(s)) {
      const n = Number(s)
      if (!Number.isFinite(n)) return null
      const ms = n < 1e12 ? n * 1000 : n
      const d = new Date(ms)
      return Number.isFinite(d.getTime()) ? d : null
    }
    const d = new Date(s)
    return Number.isFinite(d.getTime()) ? d : null
  }

  return null
}

export const formatDateTime = (value: unknown): string => {
  const d = parseDateSafe(value)
  if (!d) return ''
  const shifted = new Date(d.getTime() - 8 * 60 * 60 * 1000)
  return shifted.toLocaleString()
}
