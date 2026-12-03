import type { ProfileData } from '../../types'
import { Avatar, Badge, Card } from '../ui'
import { profileRoleLabels } from './profileFormTypes'

export const ProfileHeader = ({ profile }: { profile: ProfileData }) => {
  const name = `${profile.first_name} ${profile.last_name}`.trim() || profile.email

  return (
    <Card className="mb-5">
      <div className="flex items-center gap-4">
        <Avatar name={name} size={56} />
        <div>
          <h1 className="text-xl font-semibold text-text">{name}</h1>
          <Badge className="mt-2">{profileRoleLabels[profile.role]}</Badge>
        </div>
      </div>
    </Card>
  )
}
