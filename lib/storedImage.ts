import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import sharp from 'sharp'

type CachedImage = {
  mimeType: string
  buffer: Buffer
  expiresAt: number
}

const globalForImages = globalThis as typeof globalThis & {
  storedImageCache?: Map<string, CachedImage>
}

const imageCache = globalForImages.storedImageCache ?? new Map<string, CachedImage>()
globalForImages.storedImageCache = imageCache
const IMAGE_CACHE_TTL_MS = 10 * 60 * 1000

function decodeDataUri(image: string): { mimeType: string; buffer: Buffer } | null {
  if (!image.startsWith('data:')) return null
  const commaIndex = image.indexOf(',')
  if (commaIndex === -1) return null

  const header = image.slice(5, commaIndex)
  const payload = image.slice(commaIndex + 1)
  const mimeType = header.split(';')[0] || 'application/octet-stream'
  const isBase64 = header.includes(';base64')
  const buffer = isBase64
    ? Buffer.from(payload, 'base64')
    : Buffer.from(decodeURIComponent(payload))

  return { mimeType, buffer }
}

export function publicImageUrl(
  path: string,
  updatedAt?: Date | string | null,
  width = 800
): string {
  const version = updatedAt ? new Date(updatedAt).getTime() : Date.now()
  return `${path}?v=${version}&w=${width}`
}

export function parseImageWidth(value: string | null, fallback = 800): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return Math.min(1600, Math.max(160, Math.round(parsed)))
}

async function compressImage(
  buffer: Buffer,
  width: number
): Promise<{ mimeType: string; buffer: Buffer }> {
  try {
    const compressed = await sharp(buffer)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 72 })
      .toBuffer()
    return { mimeType: 'image/webp', buffer: compressed }
  } catch (error) {
    console.error('Image compression failed, serving original:', error)
    return { mimeType: 'application/octet-stream', buffer }
  }
}

export function toPublicImage(
  image: string | null | undefined,
  path: string,
  updatedAt?: Date | string | null
): string | null {
  if (!image) return null
  if (image.startsWith('data:')) {
    return publicImageUrl(path, updatedAt)
  }
  return image
}

export function getCachedImageResponse(cacheKey: string) {
  const cached = imageCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return imageResponse(cached.mimeType, cached.buffer)
  }
  return null
}

export async function serveStoredImage(
  cacheKey: string,
  image: string | null | undefined,
  width = 800
) {
  const sizedKey = `${cacheKey}:w${width}`
  const cachedResponse = getCachedImageResponse(sizedKey)
  if (cachedResponse) return cachedResponse

  if (!image) {
    return new NextResponse(null, { status: 404 })
  }

  if (/^https?:\/\//i.test(image)) {
    return NextResponse.redirect(image)
  }

  const decoded = decodeDataUri(image)
  if (!decoded) {
    return new NextResponse(null, { status: 404 })
  }

  const compressed = await compressImage(decoded.buffer, width)

  imageCache.set(sizedKey, {
    mimeType: compressed.mimeType === 'application/octet-stream' ? decoded.mimeType : compressed.mimeType,
    buffer: compressed.buffer,
    expiresAt: Date.now() + IMAGE_CACHE_TTL_MS,
  })

  return imageResponse(
    compressed.mimeType === 'application/octet-stream' ? decoded.mimeType : compressed.mimeType,
    compressed.buffer
  )
}

function imageResponse(mimeType: string, buffer: Buffer) {
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Content-Length': buffer.length.toString(),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}

function extractId(value: any): string | null {
  if (!value) return null
  if (typeof value === 'string') return value
  if (typeof value === 'object' && value.$oid) return value.$oid
  if (typeof value.toString === 'function') return value.toString()
  return null
}

export async function recordHasStoredImage(
  collection: 'faculty_members' | 'blogs' | 'testimonial_members',
  imageField: string,
  id: string
): Promise<boolean> {
  const ids = await idsWithStoredImage(collection, imageField)
  return ids.has(id)
}

export async function idsWithStoredImage(
  collection: 'faculty_members' | 'blogs' | 'testimonial_members',
  imageField: string
): Promise<Set<string>> {
  const result: any = await prisma.$runCommandRaw({
    aggregate: collection,
    pipeline: [
      {
        $project: {
          _id: 1,
          hasImage: {
            $cond: [
              {
                $and: [
                  { $ne: [`$${imageField}`, null] },
                  { $ne: [`$${imageField}`, ''] },
                ],
              },
              true,
              false,
            ],
          },
        },
      },
    ],
    cursor: { batchSize: 1000 },
  })

  const docs = result?.cursor?.firstBatch || []
  const ids = new Set<string>()
  for (const doc of docs) {
    if (doc?.hasImage) {
      const id = extractId(doc._id)
      if (id) ids.add(id)
    }
  }
  return ids
}
