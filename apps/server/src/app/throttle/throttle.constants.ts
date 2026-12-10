import type {
  ThrottlerModuleOptions,
  ThrottlerOptions,
} from '@nestjs/throttler';
import { userTracker } from './user-tracker';

const HOUR_MS = 60 * 60 * 1000;

// The module needs a default throttler; every throttled route overrides it.
export const THROTTLER_OPTIONS = {
  throttlers: [{ ttl: HOUR_MS, limit: 60 }],
  getTracker: userTracker,
} satisfies ThrottlerModuleOptions;

// Each upload writes a file to storage.
export const UPLOAD_THROTTLE = {
  default: { ttl: HOUR_MS, limit: 10 },
} satisfies Record<string, ThrottlerOptions>;
