// Every account's role. Readers are the only kind for now.
export const USER_ROLES = ["reader"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_USER_ROLE: UserRole = "reader";
