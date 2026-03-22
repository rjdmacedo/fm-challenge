import { existsSync, mkdirSync } from 'fs';
import { dirname, isAbsolute, join } from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { Cookie } from './cookies/cookie.entity';
import { CookieJarModule } from './cookie-jar/cookie-jar.module';
import { CookiesModule } from './cookies/cookies.module';
import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    // Load .env; ConfigService is injectable app-wide without re-importing this module.
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const configured = config.get<string>('SQLITE_PATH', 'data/app.sqlite');
        const database = isAbsolute(configured)
          ? configured
          : join(process.cwd(), configured);
        const dir = dirname(database);
        // better-sqlite3 writes a file; ensure the parent directory exists.
        if (dir && !existsSync(dir)) {
          mkdirSync(dir, { recursive: true });
        }
        return {
          type: 'better-sqlite3' as const,
          database,
          entities: [User, Cookie],
          // Dev-friendly: auto-sync schema. Use migrations in production.
          synchronize: true,
        };
      },
    }),
    UsersModule,
    AuthModule,
    CookiesModule,
    CookieJarModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
