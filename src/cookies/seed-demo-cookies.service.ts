import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEMO_ACCOUNTS, isTruthyEnv } from '../seed/demo-seed.constants';
import { UsersService } from '../users/users.service';
import { CookiesService } from './cookies.service';

/**
 * When SEED_DEMO_USERS is enabled, ensures each demo account has up to
 * SEED_COOKIES_PER_USER cookies (default 3). Fills only missing rows (idempotent).
 */
@Injectable()
export class SeedDemoCookiesService implements OnModuleInit {
  private readonly logger = new Logger(SeedDemoCookiesService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly users: UsersService,
    private readonly cookies: CookiesService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!isTruthyEnv(this.config.get<string>('SEED_DEMO_USERS'))) {
      return;
    }
    const raw = this.config.get<string>('SEED_COOKIES_PER_USER', '3');
    const perUser = Number.parseInt(raw.trim(), 10);
    if (!Number.isFinite(perUser) || perUser <= 0) {
      return;
    }

    for (const { email } of DEMO_ACCOUNTS) {
      const normalized = email.toLowerCase();
      const user = await this.users.findByEmail(normalized);
      if (!user) {
        this.logger.warn(
          `Skip cookie seed for ${normalized}: user not found (run user seed first).`,
        );
        continue;
      }
      const existing = await this.cookies.findAllForUser(user.id);
      const need = perUser - existing.length;
      if (need <= 0) {
        continue;
      }
      const [localPart = 'user'] = normalized.split('@');
      const local = localPart.replace(/[^a-z0-9-]/gi, '-');
      for (let i = 0; i < need; i++) {
        const n = existing.length + i + 1;
        await this.cookies.create(user.id, { name: `seed-${local}-${n}` });
      }
      this.logger.log(
        `Seeded ${need} cookie(s) for ${normalized} (total ${perUser})`,
      );
    }
  }
}
