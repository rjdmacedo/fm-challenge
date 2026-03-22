import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.interface';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Cookie } from './cookie.entity';
import { CookiesService } from './cookies.service';
import { CreateCookieDto } from './dto/create-cookie.dto';
import { UpdateCookieDto } from './dto/update-cookie.dto';

@Controller('cookies')
@UseGuards(JwtAuthGuard)
export class CookiesController {
  constructor(private readonly cookies: CookiesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCookieDto,
  ): Promise<Cookie> {
    return this.cookies.create(user.sub, dto);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser): Promise<Cookie[]> {
    return this.cookies.findAllForUser(user.sub);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Cookie> {
    return this.cookies.findOneForUser(id, user.sub);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCookieDto,
  ): Promise<Cookie> {
    return this.cookies.updateForUser(id, user.sub, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    await this.cookies.removeForUser(id, user.sub);
  }
}
