import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { Role } from './role.enum';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async create(
    email: string,
    passwordHash: string,
    role: Role = Role.User,
  ): Promise<User> {
    const user = this.repository.create({ role, email, passwordHash });
    return this.repository.save(user);
  }

  async findById(id: number): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({ where: { email } });
  }

  /**
   * Creates an admin user or promotes an existing user to admin. Does not change
   * password for an existing user (avoids accidental lockout on restart).
   */
  async ensureAdminBootstrap(
    email: string,
    passwordHash: string,
  ): Promise<void> {
    const existing = await this.findByEmail(email);
    if (!existing) {
      await this.create(email, passwordHash, Role.Admin);
      return;
    }
    if (existing.role !== Role.Admin) {
      existing.role = Role.Admin;
      await this.repository.save(existing);
    }
  }
}
