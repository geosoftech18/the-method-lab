import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCachedImageResponse, parseImageWidth, serveStoredImage } from '@/lib/storedImage'

export const dynamic = 'force-dynamic'

// GET blog featured image as a real, browser-cacheable image response.
// URLs are versioned (?v=updatedAt) by the list endpoint, so they can be cached long-term.
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const width = parseImageWidth(request.nextUrl.searchParams.get('w'), 900)
    const cacheKey = `blog:${params.id}:w${width}`
    const cached = getCachedImageResponse(cacheKey)
    if (cached) return cached

    const blog = await prisma.blog.findUnique({
      where: { id: params.id },
      select: { featuredImage: true },
    })

    return serveStoredImage(`blog:${params.id}`, blog?.featuredImage, width)
  } catch (error) {
    console.error('Error fetching blog image:', error)
    return new NextResponse(null, { status: 500 })
  }
}
