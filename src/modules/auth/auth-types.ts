import type { User } from '@config/database/schema';

export type AuthUser = Omit<User, 'password'> & {
  mfa?: 'pending' | 'verified';
};
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    sessionExtra: { user: AuthUser };
  }
}

export {};
