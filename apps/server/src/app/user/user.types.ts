import type { UserRole } from '@gist/contracts';

export type UserResponse = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
};
