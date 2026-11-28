import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { BackupsService } from './backups.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('backups')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class BackupsController {
  constructor(private readonly backupsService: BackupsService) {}

  @Get()
  list() {
    return this.backupsService.listBackups();
  }

  @Post()
  create() {
    return this.backupsService.createBackup();
  }

  @Post('cleanup')
  cleanup() {
    return this.backupsService.cleanOldBackups();
  }

  @Get(':filename/download')
  async download(@Param('filename') filename: string, @Res() res: Response) {
    const { filename: safeName, stream } =
      await this.backupsService.downloadBackupStream(filename);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeName}"`,
    );
    res.setHeader('Content-Type', 'application/octet-stream');
    stream.pipe(res);
  }

  @Post(':filename/restore')
  restore(@Param('filename') filename: string) {
    return this.backupsService.restoreBackup(filename);
  }
}