import {
  type ProfileAnswerInputs,
  type ProfileAnswers,
  type ProfileResponse,
  type UploadedFileRef,
} from '@agent-app/contracts';
import type { StoredFile } from '../storage/storage.types';
import { PROFILE_FILE_FIELDS } from './profile.constants';
import type { ProfileDocument } from './profile.schema';
import type {
  StoredProfileAnswers,
  StoredProfileAnswerValue,
} from './profile.types';

// Only a file question's answer is an object.
function isObject<T>(
  value: T,
): value is Exclude<T, string | number | string[]> {
  return typeof value === 'object' && !Array.isArray(value);
}

export function filesIn(answers: StoredProfileAnswers): [string, StoredFile][] {
  return PROFILE_FILE_FIELDS.flatMap((field) => {
    const file = answers[field.key];
    return isObject(file) ? [[field.key, file]] : [];
  });
}

export function uploadsIn(
  answers: ProfileAnswerInputs,
): [string, UploadedFileRef][] {
  return PROFILE_FILE_FIELDS.flatMap((field) => {
    const upload = answers[field.key];
    return isObject(upload) ? [[field.key, upload]] : [];
  });
}

export function withCommittedFiles(
  answers: ProfileAnswerInputs,
  files: [string, StoredFile][],
): StoredProfileAnswers {
  const committed = new Map(files);

  return Object.fromEntries(
    Object.entries(answers).flatMap(
      ([key, value]): [string, StoredProfileAnswerValue][] => {
        if (!isObject(value)) return [[key, value]];
        const file = committed.get(key);
        return file ? [[key, file]] : [];
      },
    ),
  );
}

// Storage paths stay on the server.
export function toPublicAnswers(answers: StoredProfileAnswers): ProfileAnswers {
  const files = filesIn(answers).map(
    ([key, { originalName, mimeType, size }]) => [
      key,
      { originalName, mimeType, size },
    ],
  );

  return { ...answers, ...Object.fromEntries(files) };
}

export function toProfileResponse(profile: ProfileDocument): ProfileResponse {
  return {
    id: profile._id.toHexString(),
    answers: toPublicAnswers(profile.answers),
    createdAt: profile.createdAt.toISOString(),
  };
}
