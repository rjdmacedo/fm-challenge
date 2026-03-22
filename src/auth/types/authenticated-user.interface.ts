import { Role } from '../../users/role.enum';

export interface AuthenticatedUser {
  sub: number;
  role: Role;
  email: string;
}
