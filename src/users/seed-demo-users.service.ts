import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash as hashPassword } from 'bcrypt';
import { DEMO_ACCOUNTS, isTruthyEnv } from '../seed/demo-seed.constants';
import { UsersService } from './users.service';

/**
 * Optional dev/demo seed: creates fixed users if missing (same password for all).
 * Enable with SEED_DEMO_USERS=true and SEED_USERS_PASSWORD (or reuse BOOTSTRAP_ADMIN_PASSWORD).
 * Does not overwrite existing users or passwords. Cookie seed runs separately in CookiesModule.
 */
@Injectable()
export class SeedDemoUsersService implements OnModuleInit {
  private readonly logger = new Logger(SeedDemoUsersService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!isTruthyEnv(this.config.get<string>('SEED_DEMO_USERS'))) {
      return;
    }
    const password =
      this.config.get<string>('SEED_USERS_PASSWORD')?.trim() ||
      this.config.get<string>('BOOTSTRAP_ADMIN_PASSWORD')?.trim();
    if (!password) {
      this.logger.warn(
        'SEED_DEMO_USERS is set but SEED_USERS_PASSWORD (or BOOTSTRAP_ADMIN_PASSWORD) is missing; skipping seed.',
      );
      return;
    }
    const passwordHash = await hashPassword(password, 10);
    for (const { email, role } of DEMO_ACCOUNTS) {
      const normalized = email.toLowerCase();
      const existing = await this.users.findByEmail(normalized);
      if (existing) {
        continue;
      }
      await this.users.create(normalized, passwordHash, role);
      this.logger.log(`Seeded user ${normalized} (${role})`);
    }
  }
}
