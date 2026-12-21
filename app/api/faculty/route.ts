import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { idsWithStoredImage, publicImageUrl } from '@/lib/storedImage'

export const dynamic = 'force-dynamic'

// GET all faculty members
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')

    const where: any = {}
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { role: { contains: search, mode: 'insensitive' } },
        { bio: { contains: search, mode: 'insensitive' } },
      ]
    }

    // List responses never include stored base64 photos. Those made production
    // payloads huge. Full image data is still available from /api/faculty/[id].
    const [faculty, idsWithImages] = await Promise.all([
      prisma.facultyMember.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          role: true,
          bio: true,
          linkedinUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      idsWithStoredImage('faculty_members', 'image'),
    ])

    const data = faculty.map((member) => ({
      ...member,
      image: idsWithImages.has(member.id)
        ? publicImageUrl(`/api/faculty/${member.id}/image`, member.updatedAt, 800)
        : null,
    }))

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    )
  } catch (error: any) {
    console.error('Error fetching faculty:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Failed to fetch faculty',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

// POST create new faculty member
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, role, bio, image, linkedinUrl } = body

    if (!name || !role || !bio) {
      return NextResponse.json(
        { success: false, error: 'Name, role, and bio are required' },
        { status: 400 }
      )
    }

    const faculty = await prisma.facultyMember.create({
      data: {
        name,
        role,
        bio,
        image: image || null,
        linkedinUrl: linkedinUrl || null,
      },
    })

    return NextResponse.json({ success: true, data: faculty }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating faculty:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Failed to create faculty member',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

