import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publicImageUrl, recordHasStoredImage } from '@/lib/storedImage'

export const dynamic = 'force-dynamic'

// GET blog by slug
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    
    const blog = await prisma.blog.findUnique({
      where: { slug },
      select: {
        id: true,
        title: true,
        content: true,
        excerpt: true,
        slug: true,
        tags: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!blog) {
      return NextResponse.json(
        { success: false, error: 'Blog not found' },
        { status: 404 }
      )
    }

    const hasImage = await recordHasStoredImage('blogs', 'featuredImage', blog.id)

    const data = {
      ...blog,
      featuredImage: hasImage
        ? publicImageUrl(`/api/blog/${blog.id}/image`, blog.updatedAt, 1400)
        : null,
    }

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    )
  } catch (error) {
    console.error('Error fetching blog by slug:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch blog' },
      { status: 500 }
    )
  }
}
