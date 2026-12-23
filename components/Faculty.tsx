'use client'

import { useState, useEffect, useLayoutEffect } from 'react'
import { fetchPublicFaculty, getCachedFaculty, seedFacultyCache, type PublicFacultyMember } from '@/lib/facultyCache'
import { toExternalUrl } from '@/lib/externalUrl'
import FacultyCarousel from './FacultyCarousel'

interface FacultyMember {
  name: string
  title: string
  bio: string
  image: string
  linkedin: string | null
}

export default function Faculty({ initialFaculty }: { initialFaculty?: PublicFacultyMember[] }) {
  const mapFaculty = (data: any[]): FacultyMember[] =>
    data.map((item: any) => ({
      name: item.name,
      title: item.role,
      bio: item.bio || '',
      image: item.image || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop',
      linkedin: toExternalUrl(item.linkedinUrl),
    }))

  const [faculty, setFaculty] = useState<FacultyMember[]>(
    initialFaculty ? mapFaculty(initialFaculty) : []
  )
  const [loading, setLoading] = useState(!initialFaculty)

  useLayoutEffect(() => {
    if (initialFaculty?.length) {
      seedFacultyCache(initialFaculty)
      return
    }
    const cached = getCachedFaculty()
    if (cached) {
      setFaculty(mapFaculty(cached))
      setLoading(false)
    }
  }, [initialFaculty])

  // Fetch faculty from database
  useEffect(() => {
    if (initialFaculty?.length) {
      setFaculty(mapFaculty(initialFaculty))
      setLoading(false)
      return
    }

    const loadFaculty = async () => {
      try {
        const data = await fetchPublicFaculty()
        setFaculty(mapFaculty(data))
      } catch (error) {
        console.error('Error fetching faculty:', error)
        setFaculty([])
      } finally {
        setLoading(false)
      }
    }

    loadFaculty()
  }, [initialFaculty])

  // Don't render if loading or no faculty
  if (loading) {
    return (
      <section id="faculty" className="section-spacing bg-[#F6F7F8] relative overflow-hidden">
        <div className="container max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
          <div className="text-center mb-12 sm:mb-16 md:mb-20">
            <p className="label-small-caps text-ablr-dark/70 mb-3 sm:mb-4 text-xs sm:text-sm">Faculty</p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-ablr-primary mb-4 sm:mb-6">
              Faculty & Collaborators
            </h2>
          </div>
          <div className="text-center py-12">
            <p className="text-gray-500">Loading faculty...</p>
          </div>
        </div>
      </section>
    )
  }

  if (faculty.length === 0) {
    return null // Don't render section if no faculty
  }

  return (
    <section id="faculty" className="section-spacing bg-[#F6F7F8] relative overflow-hidden">
      <div className="container max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
        <div className="text-center mb-12 sm:mb-16 md:mb-20">
          <p className="label-small-caps text-ablr-dark/70 mb-3 sm:mb-4 text-xs sm:text-sm">Faculty</p>
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-ablr-primary mb-4 sm:mb-6">
            Faculty & Collaborators
          </h2>
        </div>
        
        <FacultyCarousel faculty={faculty} />
      </div>
    </section>
  )
}
