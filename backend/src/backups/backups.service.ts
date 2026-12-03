import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { google, drive_v3 } from 'googleapis';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';

const execFileAsync = promisify(execFile);

@Injectable()
export class BackupsService {
  private readonly logger = new Logger(BackupsService.name);
  private readonly tempDir: string;
  private readonly folderId: string;
  private readonly retentionDays: number;
  private readonly drive: drive_v3.Drive;
  private isRunning = false;

  constructor(private readonly config: ConfigService) {
    this.tempDir = path.resolve(
      process.cwd(),
      this.config.get<string>('BACKUP_TEMP_DIR') ?? '/tmp/distribuidora-backups',
    );
    this.folderId = this.config.get<string>('GOOGLE_DRIVE_FOLDER_ID') ?? '';
    this.retentionDays = Number(
      this.config.get<string>('BACKUP_RETENTION_DAYS') ?? 14,
    );

    const clientId = this.config.get<string>('GOOGLE_OAUTH_CLIENT_ID');
    const clientSecret = this.config.get<string>('GOOGLE_OAUTH_CLIENT_SECRET');
    const refreshToken = this.config.get<string>('GOOGLE_OAUTH_REFRESH_TOKEN');

    if (!clientId || !clientSecret || !refreshToken) {
      this.logger.warn('Faltan credenciales OAuth2 de Google Drive en el entorno. Backups en la nube deshabilitados.');
      this.drive = null as any;
      return;
    }

    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    this.drive = google.drive({ version: 'v3', auth: oauth2Client });
  }

  @Cron('0 3 * * *')
  async handleScheduledBackup() {
    if (!this.drive) {
      this.logger.warn('Backup omitido: Google Drive no configurado.');
      return;
    }
    this.logger.log('Iniciando backup automático hacia Google Drive...');
    await this.createBackup();
    await this.cleanOldBackups();
  }

  async createBackup() {
    if (!this.drive) {
      throw new InternalServerErrorException(
        'Google Drive no está configurado (faltan credenciales OAuth2).',
      );
    }
    if (this.isRunning) {
      throw new InternalServerErrorException('Ya hay un backup en ejecución.');
    }
    if (!this.folderId) {
      throw new InternalServerErrorException(
        'Falta GOOGLE_DRIVE_FOLDER_ID en el entorno.',
      );
    }

    this.isRunning = true;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `distribuidora-${timestamp}.dump`;
    const tempFilePath = path.join(this.tempDir, filename);

    try {
      await fsp.mkdir(this.tempDir, { recursive: true });

      const dbUrl = this.config.get<string>('DATABASE_URL');
      if (!dbUrl) {
        throw new InternalServerErrorException('Falta DATABASE_URL en el entorno.');
      }

      await execFileAsync('pg_dump', ['--dbname', dbUrl, '-Fc', '-f', tempFilePath]);

      const { data } = await this.drive.files.create({
        requestBody: {
          name: filename,
          parents: [this.folderId],
        },
        media: {
          mimeType: 'application/octet-stream',
          body: fs.createReadStream(tempFilePath),
        },
        fields: 'id, name, size, createdTime',
      });

      this.logger.log(`Backup subido a Drive: ${data.name} (${data.id})`);
      return {
        id: data.id,
        name: data.name,
        size: Number(data.size ?? 0),
        createdTime: data.createdTime,
        message: 'Copia de seguridad generada y subida a Google Drive correctamente.',
      };
    } catch (error) {
      this.logger.error('Error al crear/subir backup a Google Drive', error);
      throw new InternalServerErrorException(
        'No se pudo generar el backup en Google Drive.',
      );
    } finally {
      await fsp.rm(tempFilePath, { force: true }).catch(() => undefined);
      this.isRunning = false;
    }
  }

  async listBackups() {
    if (!this.drive) {
      throw new InternalServerErrorException(
        'Google Drive no está configurado (faltan credenciales OAuth2).',
      );
    }
    const { data } = await this.drive.files.list({
      q: `'${this.folderId}' in parents and trashed = false and name contains '.dump'`,
      fields: 'files(id, name, size, createdTime)',
      orderBy: 'createdTime desc',
    });

    return (data.files ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      size: Number(f.size ?? 0),
      createdTime: f.createdTime,
    }));
  }

  async cleanOldBackups() {
    const cutoff = Date.now() - this.retentionDays * 24 * 60 * 60 * 1000;
    const backups = await this.listBackups();
    const deleted: string[] = [];

    for (const b of backups) {
      if (!b.id || !b.name || !b.createdTime) continue;
      if (new Date(b.createdTime).getTime() < cutoff) {
        await this.drive.files.delete({ fileId: b.id });
        deleted.push(b.name);
      }
    }

    if (deleted.length > 0) {
      this.logger.log(
        `Backups eliminados en Drive (${this.retentionDays}d): ${deleted.join(', ')}`,
      );
    }

    return { retentionDays: this.retentionDays, deleted };
  }

  async downloadBackupStream(filename: string) {
    const file = await this.findBackupByName(filename);
    const res = await this.drive.files.get(
      { fileId: file.id!, alt: 'media' },
      { responseType: 'stream' },
    );
    return { filename: file.name!, stream: res.data };
  }

  async restoreBackup(filename: string) {
    const file = await this.findBackupByName(filename);
    const dbUrl = this.config.get<string>('DATABASE_URL');
    if (!dbUrl) {
      throw new InternalServerErrorException('Falta DATABASE_URL en el entorno.');
    }

    await fsp.mkdir(this.tempDir, { recursive: true });
    const tempFilePath = path.join(
      this.tempDir,
      `restore-${path.basename(file.name!)}`,
    );

    try {
      const { stream } = await this.downloadBackupStream(filename);
      await new Promise<void>((resolve, reject) => {
        const dest = fs.createWriteStream(tempFilePath);
        stream.pipe(dest);
        dest.on('finish', () => resolve());
        dest.on('error', reject);
        stream.on('error', reject);
      });

      await execFileAsync('pg_restore', [
        '--dbname',
        dbUrl,
        '--clean',
        '--if-exists',
        '--no-owner',
        '--no-acl',
        tempFilePath,
      ]);

      this.logger.warn(`Base restaurada desde Drive (${filename})`);
      return { mensaje: 'Base de datos restaurada correctamente.', filename };
    } catch (error) {
      this.logger.error(`Error al restaurar ${filename}`, error);
      throw new InternalServerErrorException(
        'Error al restaurar el backup desde Google Drive.',
      );
    } finally {
      await fsp.rm(tempFilePath, { force: true }).catch(() => undefined);
    }
  }

  private async findBackupByName(filename: string) {
    const safeName = path.basename(filename);
    const { data } = await this.drive.files.list({
      q: `'${this.folderId}' in parents and name = '${safeName.replace(/'/g, "\\'")}' and trashed = false`,
      fields: 'files(id, name)',
      pageSize: 1,
    });

    const found = data.files?.[0];
    if (!found?.id) {
      throw new NotFoundException(
        'El archivo de backup no existe en Google Drive.',
      );
    }
    return found;
  }
}