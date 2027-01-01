export const AuthProvider = {
  Local: 'LOCAL',
  Google: 'GOOGLE',
  Microsoft: 'MICROSOFT',
} as const;

export type AuthProvider = (typeof AuthProvider)[keyof typeof AuthProvider];
