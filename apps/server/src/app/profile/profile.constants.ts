import { isFileField, PROFILE_FIELDS } from '@gist/contracts';

export const PROFILE_FILE_FIELDS = PROFILE_FIELDS.filter(isFileField);
