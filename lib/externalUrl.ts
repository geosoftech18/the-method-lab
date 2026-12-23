export function toExternalUrl(url?: string | null): string | null {
  if (!url) return null

  const trimmed = url.trim()
  if (!trimmed || trimmed === '#') return null

  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('//')) return `https:${trimmed}`

  return `https://${trimmed.replace(/^\/+/, '')}`
}
