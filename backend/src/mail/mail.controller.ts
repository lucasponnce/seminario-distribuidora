import { Controller, Post, UseGuards } from '@nestjs/common';
import { MailService } from './mail.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  // Dispara el envío de las alertas de stock mínimo y vencimiento próximo
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @Post('alertas-stock')
  enviarAlertasStock() {
    return this.mailService.enviarAlertasStock();
  }
}
