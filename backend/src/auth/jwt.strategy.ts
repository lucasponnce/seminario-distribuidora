import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Rol } from '../generated/prisma/client';

export interface JwtPayload {
  sub: number;
  username: string;
  rol: Rol;
}

export interface AuthenticatedUser {
  idUsuario: number;
  username: string;
  rol: Rol;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your_jwt_secret',
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    return {
      idUsuario: payload.sub,
      username: payload.username,
      rol: payload.rol,
    };
  }
}
