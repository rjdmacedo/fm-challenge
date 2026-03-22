import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Cookie } from './cookie.entity';
import { CookiesController } from './cookies.controller';
import { CookiesService } from './cookies.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cookie]), AuthModule],
  controllers: [CookiesController],
  providers: [CookiesService],
})
export class CookiesModule {}
