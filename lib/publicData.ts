import { prisma } from '@/lib/prisma'
import { idsWithStoredImage, publicImageUrl, recordHasStoredImage } from '@/lib/storedImage'
import type { PublicFacultyMember } from '@/lib/facultyCache'
import type { BlogDetailPost, BlogListPost } from '@/lib/blogCache'

export async function getPublicFaculty(): Promise<PublicFacultyMember[]> {
  const [faculty, idsWithImages] = await Promise.all([
    prisma.facultyMember.findMany({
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

  return faculty.map((member) => ({
    id: member.id,
    name: member.name,
    role: member.role,
    bio: member.bio,
    linkedinUrl: member.linkedinUrl,
    image: idsWithImages.has(member.id)
      ? publicImageUrl(`/api/faculty/${member.id}/image`, member.updatedAt, 800)
      : null,
  }))
}

export async function getPublishedBlogs(): Promise<BlogListPost[]> {
  const [blogs, idsWithImages] = await Promise.all([
    prisma.blog.findMany({
      where: { status: 'published' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        excerpt: true,
        slug: true,
        tags: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    idsWithStoredImage('blogs', 'featuredImage'),
  ])

  return blogs.map((blog) => ({
    id: blog.id,
    title: blog.title,
    excerpt: blog.excerpt || '',
    slug: blog.slug,
    tags: blog.tags,
    status: blog.status,
    createdAt: blog.createdAt.toISOString(),
    featuredImage: idsWithImages.has(blog.id)
      ? publicImageUrl(`/api/blog/${blog.id}/image`, blog.updatedAt, 900)
      : null,
  }))
}

export async function getPublicBlogBySlug(slug: string): Promise<BlogDetailPost | null> {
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

  if (!blog) return null

  const hasImage = await recordHasStoredImage('blogs', 'featuredImage', blog.id)

  return {
    id: blog.id,
    title: blog.title,
    content: blog.content,
    excerpt: blog.excerpt || '',
    slug: blog.slug,
    tags: blog.tags,
    status: blog.status,
    createdAt: blog.createdAt.toISOString(),
    featuredImage: hasImage
      ? publicImageUrl(`/api/blog/${blog.id}/image`, blog.updatedAt, 1400)
      : null,
    author: 'The Method Lab Team',
    readTime: '5 min read',
    likes: 0,
    comments: 0,
  }
}
