import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cookie } from './cookie.entity';
import { CreateCookieDto } from './dto/create-cookie.dto';
import { UpdateCookieDto } from './dto/update-cookie.dto';

@Injectable()
export class CookiesService {
  constructor(
    @InjectRepository(Cookie)
    private readonly repository: Repository<Cookie>,
  ) {}

  async create(userId: number, dto: CreateCookieDto): Promise<Cookie> {
    const cookie = this.repository.create({
      name: dto.name,
      user: { id: userId },
    });
    return this.repository.save(cookie);
  }

  async findAllForUser(userId: number): Promise<Cookie[]> {
    return this.repository.find({
      where: { user: { id: userId } },
      order: { id: 'ASC' },
    });
  }

  async findOneForUser(id: number, userId: number): Promise<Cookie> {
    const cookie = await this.repository.findOne({
      where: { id, user: { id: userId } },
    });
    if (!cookie) {
      // Same response whether missing or owned by another user (no ID enumeration).
      throw new NotFoundException('Cookie not found');
    }
    return cookie;
  }

  async updateForUser(
    id: number,
    userId: number,
    dto: UpdateCookieDto,
  ): Promise<Cookie> {
    const cookie = await this.findOneForUser(id, userId);
    if (dto.name !== undefined) {
      cookie.name = dto.name;
    }
    return this.repository.save(cookie);
  }

  async removeForUser(id: number, userId: number): Promise<void> {
    const cookie = await this.findOneForUser(id, userId);
    await this.repository.remove(cookie);
  }
}
