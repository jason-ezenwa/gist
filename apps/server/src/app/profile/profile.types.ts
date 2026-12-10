import type { StoredFile } from '../storage/storage.types';

export type StoredProfileAnswerValue = string | number | string[] | StoredFile;

export type StoredProfileAnswers = Record<string, StoredProfileAnswerValue>;
