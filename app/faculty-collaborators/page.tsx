import FacultyCollaboratorsClient from '@/components/FacultyCollaboratorsClient'
import { getPublicFaculty } from '@/lib/publicData'

export const dynamic = 'force-dynamic'

export default async function FacultyCollaboratorsPage() {
  const faculty = await getPublicFaculty()
  return <FacultyCollaboratorsClient initialFaculty={faculty} />
}
