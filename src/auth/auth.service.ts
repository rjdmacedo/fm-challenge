import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { QueryFailedError } from 'typeorm';
import { UsersService } from '../users/users.service';
import { Role } from '../users/role.enum';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';
import { JwtPayload } from './types/jwt-payload.interface';

/** Detects SQLite unique-index violations from TypeORM save errors. */
function isUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const driverError = error.driverError as { code?: string } | undefined;
  return (
    driverError?.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    String(error.message).toUpperCase().includes('UNIQUE')
  );
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}
§
  async signup(dto: SignupDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    try {
      // Normalize email so uniqueness and login lookups stay consistent.
      const user = await this.usersService.create(
        dto.email.toLowerCase(),
        passwordHash,
        Role.User,
      );
      return { id: user.id, email: user.email, role: user.role };
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        // 409: duplicate email at the database layer (race-safe vs. check-then-insert).
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email.toLowerCase());
    // Same generic message for missing user and bad password (avoid email enumeration).
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const payload: JwtPayload = {
      sub: user.id,
      role: user.role,
      email: user.email,
    };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
