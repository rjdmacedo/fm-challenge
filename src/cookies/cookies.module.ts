import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { Cookie } from './cookie.entity';
import { CookiesController } from './cookies.controller';
import { CookiesService } from './cookies.service';
import { SeedDemoCookiesService } from './seed-demo-cookies.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cookie]), AuthModule, UsersModule],
  controllers: [CookiesController],
  providers: [CookiesService, SeedDemoCookiesService],
  exports: [CookiesService],
})
export class CookiesModule {}
