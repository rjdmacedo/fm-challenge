import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { hash as hashPassword } from 'bcrypt';
import { UsersService } from './users.service';

/**
 * When BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD are set, ensures that
 * user exists with role admin (creates or promotes). Omit in production or use
 * only for first-time setup; passwords in env are sensitive.
 */
@Injectable()
export class AdminBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  async onModuleInit(): Promise<void> {
    const emailRaw = this.config.get<string>('BOOTSTRAP_ADMIN_EMAIL');
    const password = this.config.get<string>('BOOTSTRAP_ADMIN_PASSWORD');
    const email = emailRaw?.trim().toLowerCase();
    if (!email || !password) {
      return;
    }
    const passwordHash = await hashPassword(password, 10);
    await this.users.ensureAdminBootstrap(email, passwordHash);
    this.logger.log(`Bootstrap admin ensured for ${email}`);
  }
}
