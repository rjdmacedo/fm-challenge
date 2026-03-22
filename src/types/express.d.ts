import { Role } from '../users/role.enum';

declare global {
  namespace Express {
    interface User {
      sub: number;
      role: Role;
      email: string;
    }
  }
}

export {};
