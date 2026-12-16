import type { SessionUser } from '../common/common.types';

export type SessionRequest = { session?: { user?: SessionUser } };
