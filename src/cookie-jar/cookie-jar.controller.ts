import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '../users/role.enum';
import { CookieJarService, type CookieJarSummary } from './cookie-jar.service';

@Controller('cookie-jar')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.Admin)
export class CookieJarController {
  constructor(private readonly cookieJar: CookieJarService) {}

  @Get()
  summary(): Promise<CookieJarSummary> {
    return this.cookieJar.getSummary();
  }
}
