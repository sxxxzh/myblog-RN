export const excerptFromMarkdown = (content: string, maxLength = 150): string => {
  let text = content || ''
  text = text.replace(/(^|\n)\s*-{3,}\s*(\n|$)/g, ' ')
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  text = text.replace(/```[\s\S]*?```/g, '')
  text = text.replace(/`[^`]*`/g, '')
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, '')
  text = text.replace(/^\s{0,3}>\s?/gm, '')
  text = text.replace(/^\s{0,3}[-*+]\s+/gm, '')
  text = text.replace(/^\s{0,3}\d+\.\s+/gm, '')
  text = text.replace(/\bhttps?:\/\/\S+\b/g, '')
  text = text.replace(/[*_~]/g, '')
  text = text.replace(/[•·►▶●■◆★☆◇]/g, '')
  text = text.replace(/[|]+/g, ' ')
  text = text.replace(/-{3,}/g, '')
  text = text.replace(/<[^>]+>/g, '')
  text = text.replace(/\n\s*\n/g, '\n')
  let plain = text.replace(/\s+/g, ' ').trim()
  if (plain.length > maxLength) plain = plain.substring(0, maxLength) + '...'
  return plain
}
