import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
        private readonly usersService: UsersService,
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
        };

        // Acá generamos el token
        const accessToken = await this.jwtService.signAsync(payload);

        return { access_token: accessToken };
    }

    async register(dto: RegisterDto) {
        // usersService.create valida duplicados, hashea la contraseña y omite el password
        const usuario = await this.usersService.create(dto);

        // El usuario se registra y queda autenticado directamente con el mismo payload del login
        const payload = {
            sub: usuario.idUsuario,
            username: usuario.username,
            rol: usuario.rol,
        };

        const accessToken = await this.jwtService.signAsync(payload);

        return { access_token: accessToken, usuario };
    }
}