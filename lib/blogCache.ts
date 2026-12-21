export interface BlogListPost {
  id: string
  title: string
  excerpt: string
  tags: string[]
  status: 'published' | 'draft' | string
  featuredImage: string | null
  slug: string
  createdAt: string
}

export interface BlogDetailPost {
  id?: string
  _id?: string
  title: string
  content: string
  excerpt: string
  tags: string[]
  status: string
  featuredImage: string | null
  slug?: string
  createdAt: string
  author?: string
  readTime?: string
  likes?: number
  comments?: number
}

const LIST_STORAGE_KEY = 'ablr:blog-list'
const DETAIL_STORAGE_PREFIX = 'ablr:blog-detail:'
const CACHE_TTL_MS = 10 * 60 * 1000

let publishedList: BlogListPost[] | null = null
let publishedListPromise: Promise<BlogListPost[]> | null = null

const detailBySlug = new Map<string, BlogDetailPost>()
const detailPromises = new Map<string, Promise<BlogDetailPost | null>>()

const relatedBySlug = new Map<string, BlogListPost[]>()

function readSession<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.data || !parsed?.at) return null
    if (Date.now() - parsed.at > CACHE_TTL_MS) return null
    return parsed.data as T
  } catch {
    return null
  }
}

function writeSession(key: string, data: unknown) {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }))
  } catch {
    // Ignore quota errors
  }
}

export function getCachedPublishedBlogs(): BlogListPost[] | null {
  if (publishedList) return publishedList
  const stored = readSession<BlogListPost[]>(LIST_STORAGE_KEY)
  if (stored) {
    publishedList = stored
    return stored
  }
  return null
}

export function getCachedBlogBySlug(slug: string): BlogDetailPost | null {
  const memory = detailBySlug.get(slug)
  if (memory) return memory
  const stored = readSession<BlogDetailPost>(DETAIL_STORAGE_PREFIX + slug)
  if (stored) {
    detailBySlug.set(slug, stored)
    return stored
  }
  return null
}

export function getCachedRelatedPosts(slug: string): BlogListPost[] | null {
  return relatedBySlug.get(slug) ?? null
}

export function setCachedRelatedPosts(slug: string, posts: BlogListPost[]) {
  relatedBySlug.set(slug, posts)
}

export function seedPublishedBlogs(data: BlogListPost[]) {
  publishedList = data
  writeSession(LIST_STORAGE_KEY, data)
}

export function seedBlogDetail(slug: string, post: BlogDetailPost) {
  detailBySlug.set(slug, post)
  writeSession(DETAIL_STORAGE_PREFIX + slug, post)
}

export async function fetchPublishedBlogs(): Promise<BlogListPost[]> {
  if (publishedList) return publishedList
  if (publishedListPromise) return publishedListPromise

  publishedListPromise = (async () => {
    const response = await fetch('/api/blog?status=published')
    const result = await response.json()

    if (!result.success) {
      throw new Error(result.error || 'Failed to load blogs')
    }

    publishedList = (result.data || []) as BlogListPost[]
    writeSession(LIST_STORAGE_KEY, publishedList)
    return publishedList
  })()

  try {
    return await publishedListPromise
  } finally {
    publishedListPromise = null
  }
}

export async function fetchBlogBySlug(slug: string): Promise<BlogDetailPost | null> {
  const cached = detailBySlug.get(slug)
  if (cached) return cached

  const inFlight = detailPromises.get(slug)
  if (inFlight) return inFlight

  const promise = (async () => {
    const response = await fetch(`/api/blog/slug/${slug}`)
    const result = await response.json()

    if (!result.success || !result.data) {
      return null
    }

    const post: BlogDetailPost = {
      ...result.data,
      author: 'The Method Lab Team',
      readTime: '5 min read',
      likes: 0,
      comments: 0,
    }
    detailBySlug.set(slug, post)
    writeSession(DETAIL_STORAGE_PREFIX + slug, post)
    return post
  })()

  detailPromises.set(slug, promise)

  try {
    return await promise
  } finally {
    detailPromises.delete(slug)
  }
}

export function prefetchBlogBySlug(slug: string) {
  if (!slug || detailBySlug.has(slug) || detailPromises.has(slug)) return
  fetchBlogBySlug(slug).catch(() => {
    // Prefetch is best-effort
  })
}
