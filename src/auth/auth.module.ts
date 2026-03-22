import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        // Numeric seconds keep typings simple (vs. ms-style strings like "7d").
        const secondsRaw = configService.get<string>('JWT_EXPIRES_IN_SECONDS');
        const expiresIn = secondsRaw ? Number(secondsRaw) : 60 * 60 * 24 * 7;
        return {
          secret: configService.getOrThrow<string>('JWT_SECRET'),
          signOptions: { expiresIn },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard],
  // JwtModule export lets other modules inject JwtService without importing AuthModule internals.
  exports: [AuthService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
