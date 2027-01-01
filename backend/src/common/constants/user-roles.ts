export const UserRole = {
  SuperAdmin: 'SUPER_ADMIN',
  User: 'USER',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const userRoles = Object.values(UserRole);
