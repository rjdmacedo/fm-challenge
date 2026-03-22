import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cookie } from '../cookies/cookie.entity';

export type CookieJarEntry = {
  id: number;
  name: string;
  userId: number;
  userEmail: string;
};

export type CookieJarSummary = {
  total: number;
  cookies: CookieJarEntry[];
};

@Injectable()
export class CookieJarService {
  constructor(
    @InjectRepository(Cookie)
    private readonly repository: Repository<Cookie>,
  ) {}

  async getSummary(): Promise<CookieJarSummary> {
    const rows = await this.repository.find({
      relations: { user: true },
      order: { id: 'ASC' },
    });
    return {
      total: rows.length,
      cookies: rows.map((c) => ({
        id: c.id,
        name: c.name,
        userId: c.user.id,
        userEmail: c.user.email,
      })),
    };
  }
}
