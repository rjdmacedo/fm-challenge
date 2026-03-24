import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { QueryFailedError } from 'typeorm';
import { Role } from '../users/role.enum';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<Pick<UsersService, 'create' | 'findByEmail'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'sign'>>;

  beforeEach(() => {
    usersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
    };
    jwtService = { sign: jest.fn() };
    service = new AuthService(
      jwtService as unknown as JwtService,
      usersService as unknown as UsersService,
    );
    jest.clearAllMocks();
  });

  describe('signup', () => {
    it('normalizes email, hashes password, and returns public user fields', async () => {
      mockedBcrypt.hash.mockResolvedValue('hashed' as never);
      const user: User = {
        id: 1,
        email: 'a@example.com',
        passwordHash: 'hashed',
        role: Role.User,
      };
      usersService.create.mockResolvedValue(user);

      await expect(
        service.signup({ email: 'A@Example.com', password: '12345678' }),
      ).resolves.toEqual({
        id: 1,
        email: 'a@example.com',
        role: Role.User,
      });

      expect(mockedBcrypt.hash).toHaveBeenCalledWith('12345678', 10);
      expect(usersService.create).toHaveBeenCalledWith(
        'a@example.com',
        'hashed',
        Role.User,
      );
    });

    it('maps unique constraint violations to ConflictException', async () => {
      mockedBcrypt.hash.mockResolvedValue('hashed' as never);
      const driverError = Object.assign(new Error('constraint'), {
        code: 'SQLITE_CONSTRAINT_UNIQUE',
      });
      usersService.create.mockRejectedValue(
        new QueryFailedError('q', [], driverError),
      );

      await expect(
        service.signup({ email: 'taken@example.com', password: '12345678' }),
      ).rejects.toMatchObject({
        response: { message: 'Email is already registered' },
      });
    });
  });

  describe('login', () => {
    it('returns a JWT when credentials match', async () => {
      const user: User = {
        id: 2,
        email: 'u@example.com',
        passwordHash: 'stored-hash',
        role: Role.User,
      };
      usersService.findByEmail.mockResolvedValue(user);
      mockedBcrypt.compare.mockResolvedValue(true as never);
      jwtService.sign.mockReturnValue('jwt-token');

      await expect(
        service.login({ email: 'U@Example.com', password: 'any-password' }),
      ).resolves.toEqual({ access_token: 'jwt-token' });

      expect(usersService.findByEmail).toHaveBeenCalledWith('u@example.com');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 2,
        role: Role.User,
        email: 'u@example.com',
      });
    });

    it('throws UnauthorizedException when user is missing', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({ email: 'ghost@example.com', password: 'x' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when password does not match', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 1,
        email: 'u@example.com',
        passwordHash: 'hash',
        role: Role.User,
      });
      mockedBcrypt.compare.mockResolvedValue(false as never);

      await expect(
        service.login({ email: 'u@example.com', password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
