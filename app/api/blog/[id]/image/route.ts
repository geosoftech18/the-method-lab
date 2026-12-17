import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET blog featured image as a real, browser-cacheable image response.
// URLs are versioned (?v=updatedAt) by the list endpoint, so they can be cached long-term.
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const blog = await prisma.blog.findUnique({
      where: { id: params.id },
      select: { featuredImage: true },
    })

    const image = blog?.featuredImage
    if (!image) {
      return new NextResponse(null, { status: 404 })
    }

    // External URL – just redirect
    if (/^https?:\/\//i.test(image)) {
      return NextResponse.redirect(image)
    }

    const match = image.match(/^data:([^;,]+)(;base64)?,([\s\S]*)$/)
    if (!match) {
      return new NextResponse(null, { status: 404 })
    }

    const [, mimeType, isBase64, payload] = match
    const buffer = isBase64
      ? Buffer.from(payload, 'base64')
      : Buffer.from(decodeURIComponent(payload))

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('Error fetching blog image:', error)
    return new NextResponse(null, { status: 500 })
  }
}
