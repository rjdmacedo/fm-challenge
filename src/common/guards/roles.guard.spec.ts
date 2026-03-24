import { ForbiddenException } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../users/role.enum';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

function mockContext(request: { user?: { role?: Role } }): ExecutionContext {
  return {
    getHandler: () => jest.fn(),
    getClass: () => jest.fn(),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('allows the request when no roles are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const ctx = mockContext({});
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows the request when required roles array is empty', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([]);
    expect(guard.canActivate(mockContext({ user: { role: Role.User } }))).toBe(
      true,
    );
  });

  it('allows when the user has one of the required roles', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) =>
        key === ROLES_KEY ? [Role.Admin, Role.User] : undefined,
      );
    expect(guard.canActivate(mockContext({ user: { role: Role.User } }))).toBe(
      true,
    );
  });

  it('throws when the user role is not allowed', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) => (key === ROLES_KEY ? [Role.Admin] : []));
    expect(() =>
      guard.canActivate(mockContext({ user: { role: Role.User } })),
    ).toThrow(ForbiddenException);
  });

  it('throws when the user is missing from the request', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockImplementation((key) => (key === ROLES_KEY ? [Role.Admin] : []));
    expect(() => guard.canActivate(mockContext({}))).toThrow(
      ForbiddenException,
    );
  });
});
