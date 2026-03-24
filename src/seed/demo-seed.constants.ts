import { Role } from '../users/role.enum';

/** Demo accounts used by user + cookie seed (Insomnia-aligned emails). */
export const DEMO_ACCOUNTS: ReadonlyArray<{ email: string; role: Role }> = [
  { email: 'admin@mail.com', role: Role.Admin },
  { email: 'user-a@mail.com', role: Role.User },
  { email: 'user-b@mail.com', role: Role.User },
  { email: 'user-c@mail.com', role: Role.User },
];

export function isTruthyEnv(value: string | undefined): boolean {
  if (!value) {
    return false;
  }
  const v = value.trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}
