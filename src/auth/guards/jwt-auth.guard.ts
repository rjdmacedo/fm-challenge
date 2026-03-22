import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Protects routes with Passport's registered "jwt" strategy (Bearer token). */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
