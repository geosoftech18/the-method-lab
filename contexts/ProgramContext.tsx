'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { usePathname } from 'next/navigation'

interface Program {
  id: string
  title: string
  description?: string
  duration: string
  startDate?: string
  endDate?: string
  nextCohort?: string
  isSelfPaced?: boolean
  mode: 'live' | 'pre-recorded'
  wing: string
  audience: 'students' | 'professionals' | 'organisations'
  image?: string
  faculty?: Array<{
    name: string
    role: string
    bio: string
    image?: string
  }>
  whoItsFor?: string[]
  learningObjectives?: string[]
  outcomes?: string[]
  brochureUrl?: string
  faqs?: Array<{
    question: string
    answer: string
  }>
  certificate?: {
    title: string
    description: string
    image?: string
  }
  testimonials?: Array<{
    quote: string
    author: string
    role: string
  }>
}

interface Course {
  id: string
  title: string
  tagline?: string
  formatLine?: string
  microTrustLine?: string
  primaryCtaUrl?: string
  secondaryCtaUrl?: string
  overview?: string
  wing?: string
  whoItsFor?: string[]
  learningObjectives?: string[]
  learningOutcomes?: string[]
  whatsIncluded?: string
  howItWorks?: string
  certificationDescription?: string
  price?: number
  earlyAccessPrice?: number
  institutionalLicensing?: string
  bulkPurchaseOption?: string
  readyToBeginText?: string
  startImmediatelyText?: string
  enrolNowUrl?: string
  downloadSyllabusUrl?: string
  image?: string
  faculty?: Array<{
    name: string
    role: string
    bio: string
    image?: string
  }>
  faqs?: Array<{
    question: string
    answer: string
  }>
}

interface ProgramContextType {
  programs: Program[]
  courses: Course[]
  loading: boolean
  error: string | null
  refreshPrograms: () => Promise<void>
  refreshCourses: () => Promise<void>
  getProgramById: (id: string) => Program | undefined
  getCourseById: (id: string) => Course | undefined
}

// Initialize with default value to prevent undefined context issues
const ProgramContext = createContext<ProgramContextType>({
  programs: [],
  courses: [],
  loading: true,
  error: null,
  refreshPrograms: async () => {},
  refreshCourses: async () => {},
  getProgramById: () => undefined,
  getCourseById: () => undefined,
})

// Default context value for SSR
const defaultContextValue: ProgramContextType = {
  programs: [],
  courses: [],
  loading: true,
  error: null,
  refreshPrograms: async () => {},
  refreshCourses: async () => {},
  getProgramById: () => undefined,
  getCourseById: () => undefined,
}

export function ProgramProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isAdminRoute = pathname?.startsWith('/admin') ?? false

  // Check if we're in a browser environment
  const [isClient, setIsClient] = useState(false)
  
  useEffect(() => {
    setIsClient(true)
  }, [])

  const [programs, setPrograms] = useState<Program[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPrograms = async () => {
    try {
      setError(null)
      const response = await fetch('/api/programs')
      if (response.ok) {
        const data = await response.json()
        setPrograms(data)
      } else {
        setError('Failed to fetch programs')
      }
    } catch (err) {
      console.error('Error fetching programs:', err)
      setError('Error loading programs')
    }
  }

  const fetchCourses = async () => {
    try {
      setError(null)
      const response = await fetch('/api/courses')
      if (response.ok) {
        const data = await response.json()
        setCourses(data)
      } else {
        setError('Failed to fetch courses')
      }
    } catch (err) {
      console.error('Error fetching courses:', err)
      setError('Error loading courses')
    }
  }

  useEffect(() => {
    // Only fetch on client side
    if (!isClient) return

    // Admin pages load their own list data. Skip the public programme
    // payload here so /admin does not download full program/course records.
    if (isAdminRoute) {
      setLoading(false)
      return
    }
    
    const fetchAll = async () => {
      setLoading(true)
      await Promise.all([fetchPrograms(), fetchCourses()])
      setLoading(false)
    }
    fetchAll()
  }, [isClient, isAdminRoute])

  const refreshPrograms = async () => {
    await fetchPrograms()
  }

  const refreshCourses = async () => {
    await fetchCourses()
  }

  const getProgramById = (id: string) => {
    return programs.find(p => p.id === id)
  }

  const getCourseById = (id: string) => {
    return courses.find(c => c.id === id)
  }

  // During SSR, provide default values
  const contextValue = isClient ? {
    programs,
    courses,
    loading,
    error,
    refreshPrograms,
    refreshCourses,
    getProgramById,
    getCourseById,
  } : defaultContextValue

  return (
    <ProgramContext.Provider value={contextValue}>
      {children}
    </ProgramContext.Provider>
  )
}

export function usePrograms() {
  // Context always has a default value, so this should never be undefined
  const context = useContext(ProgramContext)
  return context
}


