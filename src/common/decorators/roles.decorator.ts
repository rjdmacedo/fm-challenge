import { SetMetadata } from '@nestjs/common';
import { Role } from '../../users/role.enum';

export const ROLES_KEY = 'roles';

/** Restricts a route to JWT-authenticated users whose `role` matches one of the values. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
