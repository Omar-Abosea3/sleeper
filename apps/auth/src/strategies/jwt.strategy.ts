import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { UsersService } from '../users/users.service.js';
import { type Request } from 'express';
import { TokenPayload } from '../interfaces/token-interface.js';

declare global {
  namespace Express {
    interface Request {
      Authentication?: string;
    }
  }
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly userService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => request?.cookies?.Authentication || request?.Authentication || request?.headers.Authentication,
      ]),
      secretOrKey:configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate({userId}:TokenPayload) {
      return this.userService.getUser({_id:userId})
  }
}
