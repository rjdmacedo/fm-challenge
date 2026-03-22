import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Cookie } from '../cookies/cookie.entity';
import { RolesGuard } from '../common/guards/roles.guard';
import { CookieJarController } from './cookie-jar.controller';
import { CookieJarService } from './cookie-jar.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cookie]), AuthModule],
  controllers: [CookieJarController],
  providers: [CookieJarService, RolesGuard],
})
export class CookieJarModule {}
