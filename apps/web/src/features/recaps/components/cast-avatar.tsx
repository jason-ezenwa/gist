import { Avatar, AvatarFallback, AvatarGroup } from '@/components/ui/avatar'
import { castInitial, castTone } from '../recaps.utils'

// A character's initial, coloured by their place in the cast.
export function CastAvatar({ name, cast, size }: { name: string; cast: string[]; size?: 'sm' | 'default' }) {
  const position = cast.indexOf(name)

  return (
    <Avatar size={size} aria-hidden="true">
      <AvatarFallback tone={castTone(position === -1 ? cast.length : position)}>{castInitial(name)}</AvatarFallback>
    </Avatar>
  )
}

// The whole cast, most prominent first.
export function CastAvatars({ cast }: { cast: string[] }) {
  return (
    <AvatarGroup role="img" aria-label={`Cast: ${cast.join(', ')}`}>
      {cast.map((name) => (
        <CastAvatar key={name} name={name} cast={cast} size="sm" />
      ))}
    </AvatarGroup>
  )
}
