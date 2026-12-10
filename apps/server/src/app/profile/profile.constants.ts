import { isFileField, PROFILE_FIELDS } from '@agent-app/contracts';

export const PROFILE_FILE_FIELDS = PROFILE_FIELDS.filter(isFileField);
