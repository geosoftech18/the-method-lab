export interface PublicFacultyMember {
  id: string
  name: string
  role: string
  bio: string
  image: string | null
  linkedinUrl: string | null
}

const STORAGE_KEY = 'ablr:faculty-list'
const CACHE_TTL_MS = 10 * 60 * 1000

let memoryCache: PublicFacultyMember[] | null = null
let inFlight: Promise<PublicFacultyMember[]> | null = null

function readSessionCache(): PublicFacultyMember[] | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.data || !parsed?.at) return null
    if (Date.now() - parsed.at > CACHE_TTL_MS) return null
    return parsed.data as PublicFacultyMember[]
  } catch {
    return null
  }
}

function writeSessionCache(data: PublicFacultyMember[]) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ at: Date.now(), data }))
  } catch {
    // Ignore quota errors
  }
}

export function getCachedFaculty(): PublicFacultyMember[] | null {
  if (memoryCache) return memoryCache
  const stored = readSessionCache()
  if (stored) {
    memoryCache = stored
    return stored
  }
  return null
}

export function seedFacultyCache(data: PublicFacultyMember[]) {
  memoryCache = data
  writeSessionCache(data)
}

export async function fetchPublicFaculty(): Promise<PublicFacultyMember[]> {
  const cached = getCachedFaculty()
  if (cached) return cached
  if (inFlight) return inFlight

  inFlight = (async () => {
    const response = await fetch('/api/faculty')
    const result = await response.json()
    if (!result.success) {
      throw new Error(result.error || 'Failed to load faculty')
    }
    memoryCache = (result.data || []) as PublicFacultyMember[]
    writeSessionCache(memoryCache)
    return memoryCache
  })()

  try {
    return await inFlight
  } finally {
    inFlight = null
  }
}
