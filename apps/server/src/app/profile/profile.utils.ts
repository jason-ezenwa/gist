import type { ProfileResponse } from '@gist/contracts';
import type { ProfileDocument } from './profile.schema';

export function toProfileResponse(profile: ProfileDocument): ProfileResponse {
  return {
    id: profile._id.toHexString(),
    genres: profile.genres,
    recapStyle: profile.recapStyle,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}
