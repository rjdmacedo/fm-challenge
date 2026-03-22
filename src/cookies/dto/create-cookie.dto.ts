import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCookieDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name: string;
}
