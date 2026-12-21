import { notFound } from 'next/navigation'
import BlogDetailClient from '@/components/BlogDetailClient'
import { getPublicBlogBySlug } from '@/lib/publicData'

export const dynamic = 'force-dynamic'

export default async function BlogDetailPage({
  params,
}: {
  params: { slug: string } | Promise<{ slug: string }>
}) {
  const { slug } = await Promise.resolve(params)
  const post = await getPublicBlogBySlug(slug)

  if (!post) {
    notFound()
  }

  return <BlogDetailClient slug={slug} initialPost={post} />
}
