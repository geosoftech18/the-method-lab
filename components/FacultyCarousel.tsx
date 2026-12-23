'use client'

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Linkedin } from 'lucide-react'
import ScrollAnimation from './ScrollAnimation'

export interface FacultyCarouselMember {
  name: string
  title: string
  bio: string
  image: string
  linkedin: string | null
}

export default function FacultyCarousel({ faculty }: { faculty: FacultyCarouselMember[] }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null)
  const [canHover, setCanHover] = useState(false)

  const getCardsPerView = () => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth >= 768) return 4
      if (window.innerWidth >= 640) return 2
      return 1
    }
    return 4
  }

  const [cardsPerView, setCardsPerView] = useState(4)

  useEffect(() => {
    const handleResize = () => {
      setCardsPerView(getCardsPerView())
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
    const updateHoverSupport = () => setCanHover(hoverQuery.matches)

    updateHoverSupport()
    hoverQuery.addEventListener('change', updateHoverSupport)
    return () => hoverQuery.removeEventListener('change', updateHoverSupport)
  }, [])

  const maxIndex = Math.max(0, faculty.length - cardsPerView)

  useEffect(() => {
    if (faculty.length > 0 && currentIndex > maxIndex) {
      setCurrentIndex(maxIndex)
    }
  }, [cardsPerView, maxIndex, currentIndex, faculty.length])

  const closeActiveCard = () => {
    setActiveCardIndex(null)
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  }

  const useTapToggle = !canHover || cardsPerView < 4

  const toggleCard = (index: number) => {
    if (!useTapToggle) return
    setActiveCardIndex((current) => (current === index ? null : index))
  }

  const next = () => {
    closeActiveCard()
    setIsTransitioning(true)
    setTimeout(() => {
      setCurrentIndex((prev) => {
        const newIndex = prev >= maxIndex ? 0 : prev + 1
        return newIndex
      })
      setIsTransitioning(false)
    }, 300)
  }

  const prev = () => {
    closeActiveCard()
    setIsTransitioning(true)
    setTimeout(() => {
      setCurrentIndex((prev) => {
        const newIndex = prev <= 0 ? maxIndex : prev - 1
        return newIndex
      })
      setIsTransitioning(false)
    }, 300)
  }

  return (
    <div className="relative">
      <ScrollAnimation direction="up">
        <div className="overflow-hidden -mx-2 sm:-mx-3 md:-mx-4">
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${currentIndex * (100 / Math.max(cardsPerView, 1))}%)` }}
          >
            {faculty.map((member, index) => (
              <div
                key={index}
                className="w-full sm:w-1/2 md:w-1/4 px-2 sm:px-3 md:px-4 flex-shrink-0"
              >
                <div
                  className="relative rounded-lg overflow-hidden card-elevated group cursor-pointer flex flex-col bg-white"
                  onClick={() => toggleCard(index)}
                  onKeyDown={(event) => {
                    if (!useTapToggle) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      toggleCard(index)
                    }
                  }}
                  role={useTapToggle ? 'button' : undefined}
                  tabIndex={useTapToggle ? 0 : undefined}
                  aria-expanded={useTapToggle ? activeCardIndex === index : undefined}
                >
                  <div className="relative w-full aspect-[4/5] overflow-hidden bg-gray-100">
                    <img
                      src={member.image}
                      alt={member.name}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover object-top"
                    />
                  </div>

                  <div className="relative z-10 bg-white px-4 sm:px-5 pt-3 pb-4 min-h-[112px] sm:min-h-[120px] flex flex-col justify-start">
                    <h3 className="text-ablr-primary text-base sm:text-lg md:text-xl font-serif font-bold leading-snug line-clamp-2">
                      {member.name}
                    </h3>
                    <p className="text-gray-700 text-xs sm:text-sm font-sans mt-1 leading-snug line-clamp-3">
                      {member.title}
                    </p>
                  </div>

                  {(member.bio || member.linkedin) && (
                    <div className={`absolute inset-0 z-20 bg-ablr-primary flex items-center justify-center px-5 py-6 transition-opacity duration-300 ${
                      activeCardIndex === index
                        ? 'opacity-100 pointer-events-auto'
                        : 'opacity-0 pointer-events-none'
                    } ${
                      !useTapToggle
                        ? 'group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto'
                        : ''
                    }`}>
                      <div className="flex flex-col items-center text-center gap-4 max-h-full">
                        {member.bio && (
                          <p className="text-white text-sm leading-relaxed line-clamp-6">
                            {member.bio}
                          </p>
                        )}
                        {member.linkedin && (
                          <a
                            href={member.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-white font-semibold hover:text-white/90"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Linkedin size={22} className="shrink-0" />
                            <span>LinkedIn</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-center items-center gap-4 sm:gap-6 mt-8 sm:mt-10 md:mt-12">
          <button
            onClick={prev}
            disabled={currentIndex === 0}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-ablr-primary/30 hover:border-ablr-primary hover:bg-ablr-primary/5 transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Previous faculty members"
          >
            <ChevronLeft size={20} className="sm:w-[24px] sm:h-[24px] text-ablr-primary" />
          </button>

          <div className="flex gap-2 sm:gap-3">
            {Array.from({ length: maxIndex + 1 }).map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  closeActiveCard()
                  setIsTransitioning(true)
                  setTimeout(() => {
                    setCurrentIndex(index)
                    setIsTransitioning(false)
                  }, 300)
                }}
                className={`h-2.5 sm:h-3 rounded-full transition-all duration-300 ${
                  index === currentIndex ? 'bg-ablr-primary w-6 sm:w-8' : 'bg-gray-300 hover:bg-gray-400 w-2.5 sm:w-3'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <button
            onClick={next}
            disabled={currentIndex >= maxIndex}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-ablr-primary/30 hover:border-ablr-primary hover:bg-ablr-primary/5 transition-all duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Next faculty members"
          >
            <ChevronRight size={20} className="sm:w-[24px] sm:h-[24px] text-ablr-primary" />
          </button>
        </div>
      </ScrollAnimation>
    </div>
  )
}
