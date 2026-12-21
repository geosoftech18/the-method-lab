import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCachedImageResponse, parseImageWidth, serveStoredImage } from '@/lib/storedImage'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const width = parseImageWidth(request.nextUrl.searchParams.get('w'), 800)
    const cacheKey = `faculty:${params.id}:w${width}`
    const cached = getCachedImageResponse(cacheKey)
    if (cached) return cached

    const faculty = await prisma.facultyMember.findUnique({
      where: { id: params.id },
      select: { image: true },
    })

    return serveStoredImage(`faculty:${params.id}`, faculty?.image, width)
  } catch (error) {
    console.error('Error fetching faculty image:', error)
    return new NextResponse(null, { status: 500 })
  }
}
