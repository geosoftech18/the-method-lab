import BlogListing from '@/components/BlogListing'
import { getPublishedBlogs } from '@/lib/publicData'

export const dynamic = 'force-dynamic'

export default async function BlogPage() {
  const posts = await getPublishedBlogs()
  return <BlogListing initialPosts={posts} />
}
