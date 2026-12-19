import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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
    })

    if (!blog) {
      return NextResponse.json(
        { success: false, error: 'Blog not found' },
        { status: 404 }
      )
    }

    // Serve large base64 featured images via a cacheable image URL instead of
    // embedding them in the JSON payload. Full image data is still available
    // from /api/blog/[id] for admin editing.
    const isDataUri = !!blog.featuredImage && blog.featuredImage.startsWith('data:')
    const data = {
      ...blog,
      featuredImage: isDataUri
        ? `/api/blog/${blog.id}/image?v=${new Date(blog.updatedAt).getTime()}`
        : blog.featuredImage,
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error fetching blog by slug:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch blog' },
      { status: 500 }
    )
  }
}
