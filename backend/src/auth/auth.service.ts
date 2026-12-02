import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import type { AuthenticatedUser } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
  ) {}

  async login(dto: LoginDto) {
    // Buscamos al usuario por nombre de usuario
    const usuario = await this.prisma.usuario.findUnique({
      where: { username: dto.username },
    });

    // Si no existe ese nombre de usuario, rechazamos el login
    if (!usuario) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos');
    }

    // Verificamos la contraseña
    const passwordValida = await bcrypt.compare(dto.password, usuario.password);

    if (!passwordValida) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos');
    }

    // Verificamos que el usuario esté activo
    if (!usuario.activo) {
      throw new UnauthorizedException('El usuario está inactivo');
    }

    // Estos son los datos que vamos a guardar dentro del JWT
    const payload = {
      sub: usuario.idUsuario,
      username: usuario.username,
      rol: usuario.rol,
      nombre: usuario.nombre,
    };

    // Acá generamos el token
    const accessToken = await this.jwtService.signAsync(payload);

    return { access_token: accessToken };
  }

  async register(dto: RegisterDto) {
    // usersService.create valida duplicados, hashea la contraseña y omite el password
    const usuario = await this.usersService.create(dto);

    // Un administrador crea usuarios; no se genera token de sesión para el usuario nuevo
    return { usuario };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });

    // Misma respuesta exista o no el email, para no revelar qué cuentas están dadas de alta
    if (!usuario || !usuario.activo) {
      return { message: 'Si el email existe, recibirás un link' };
    }

    const token = crypto.randomUUID();
    const expires = new Date(Date.now() + 1000 * 60 * 60); // 1 hora

    await this.prisma.usuario.update({
      where: { idUsuario: usuario.idUsuario },
      data: { resetPasswordToken: token, resetPasswordExpires: expires },
    });

    await this.mailService.sendResetPasswordEmail(usuario.email, token);

    return { message: 'Si el email existe, recibirás un link' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const usuario = await this.prisma.usuario.findFirst({
      where: { resetPasswordToken: dto.token },
    });

    if (!usuario) {
      throw new BadRequestException('El enlace de recuperación no es válido');
    }

    if (
      !usuario.resetPasswordExpires ||
      usuario.resetPasswordExpires < new Date()
    ) {
      throw new BadRequestException('El enlace de recuperación venció');
    }

    const password = await bcrypt.hash(dto.password, 10);

    // El token se descarta al usarlo, así no se puede reutilizar el mismo enlace
    await this.prisma.usuario.update({
      where: { idUsuario: usuario.idUsuario },
      data: { password, resetPasswordToken: null, resetPasswordExpires: null },
    });

    return { message: 'Contraseña actualizada' };
  }

  // RF-5 / CU-43: el usuario cambia su propia contraseña validando la actual
  async changePassword(usuario: AuthenticatedUser, dto: ChangePasswordDto) {
    const actual = await this.prisma.usuario.findUnique({
      where: { idUsuario: usuario.idUsuario },
    });

    if (!actual || !actual.activo) {
      throw new UnauthorizedException('Usuario no encontrado o inactivo');
    }

    const passwordValida = await bcrypt.compare(
      dto.passwordActual,
      actual.password,
    );

    if (!passwordValida) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }

    const password = await bcrypt.hash(dto.passwordNueva, 10);

    await this.prisma.usuario.update({
      where: { idUsuario: usuario.idUsuario },
      data: {
        password,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    return { message: 'Contraseña actualizada' };
  }
}
