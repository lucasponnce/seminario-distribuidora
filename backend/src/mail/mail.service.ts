import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Rol } from '../generated/prisma/client';
import { obtenerStockDisponiblePorProducto } from '../stock/stock-disponible.util';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;

  constructor(private readonly prisma: PrismaService) {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? 'localhost',
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER ?? '',
        pass: process.env.SMTP_PASS ?? '',
      },
    });
  }

  async sendResetPasswordEmail(email: string, token: string): Promise<void> {
    // El link tiene que apuntar a la ruta /reset-password del frontend, que es la que
    // lee el token de la query string y muestra el formulario de nueva contraseña.
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:4200';
    const link = `${frontendUrl}/reset-password?token=${token}`;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM ?? 'noreply@example.com',
      to: email,
      subject: 'Recuperá tu contraseña',
      html: `<p>Hacé clic en el siguiente enlace para cambiar tu contraseña:</p><p><a href="${link}">${link}</a></p>`,
    });
  }

  async sendStockMinimoEmail(
    email: string,
    productos: {
      codigoInterno: string;
      descripcion: string | null;
      stockActual: number;
      stockDisponible: number;
      stockMinimo: number;
    }[],
  ): Promise<void> {
    const filas = productos
      .map(
        (p) =>
          `<li>${p.descripcion ?? p.codigoInterno} (${p.codigoInterno}): stock disponible ${p.stockDisponible}, stock total ${p.stockActual}, mínimo ${p.stockMinimo}</li>`,
      )
      .join('');

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM ?? 'noreply@example.com',
      to: email,
      subject: 'Alerta de stock mínimo',
      html: `<p>Los siguientes productos están en o por debajo de su stock mínimo:</p><ul>${filas}</ul>`,
    });
  }

  async sendVencimientoProximoEmail(
    email: string,
    lotes: {
      numeroLote: string;
      descripcion: string | null;
      codigoInterno: string;
      fechaVencimiento: Date;
    }[],
  ): Promise<void> {
    const filas = lotes
      .map(
        (l) =>
          `<li>${l.descripcion ?? l.codigoInterno} (${l.codigoInterno}) - lote ${l.numeroLote}: vence el ${l.fechaVencimiento.toLocaleDateString('es-AR')}</li>`,
      )
      .join('');

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM ?? 'noreply@example.com',
      to: email,
      subject: 'Lotes próximos a vencer',
      html: `<p>Los siguientes lotes vencen en 7 días o menos:</p><ul>${filas}</ul>`,
    });
  }

  // RN 2 y RN 4: arma las alertas y las envía a todos los Encargados de Stock activos
  async enviarAlertasStock(): Promise<{
    destinatarios: number;
    productos: number;
    lotes: number;
  }> {
    const productosActivos = await this.prisma.producto.findMany({
      where: { activo: true },
      select: {
        idProducto: true,
        codigoInterno: true,
        descripcion: true,
        stockActual: true,
        stockMinimo: true,
      },
    });

    const disponibles = await obtenerStockDisponiblePorProducto(
      this.prisma,
      productosActivos.map((p) => p.idProducto),
    );

    const productos = productosActivos
      .map((p) => ({
        ...p,
        stockDisponible: disponibles.get(p.idProducto) ?? 0,
      }))
      .filter((p) => p.stockDisponible <= p.stockMinimo);

    const lotes = await this.prisma.lote.findMany({
      where: {
        activo: true,
        cantidad: { gt: 0 },
        fechaVencimiento: { lte: this.sumarDias(new Date(), 7) },
      },
      include: {
        producto: { select: { codigoInterno: true, descripcion: true } },
      },
    });

    const encargados = await this.prisma.usuario.findMany({
      where: { rol: Rol.ENCARGADO_STOCK, activo: true },
      select: { email: true },
    });

    for (const encargado of encargados) {
      if (productos.length > 0) {
        await this.sendStockMinimoEmail(encargado.email, productos);
      }
      if (lotes.length > 0) {
        await this.sendVencimientoProximoEmail(
          encargado.email,
          lotes.map((l) => ({
            numeroLote: l.numeroLote,
            descripcion: l.producto.descripcion,
            codigoInterno: l.producto.codigoInterno,
            fechaVencimiento: l.fechaVencimiento,
          })),
        );
      }
    }

    return {
      destinatarios: encargados.length,
      productos: productos.length,
      lotes: lotes.length,
    };
  }

  private sumarDias(fecha: Date, dias: number): Date {
    const resultado = new Date(fecha);
    resultado.setDate(resultado.getDate() + dias);
    return resultado;
  }
}
