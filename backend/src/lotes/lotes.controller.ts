import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { LotesService } from './lotes.service';
import { CreateLoteDto } from './dto/create-lote.dto';
import { UpdateLoteDto } from './dto/update-lote.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('lotes')
export class LotesController {
  constructor(private readonly lotesService: LotesService) {}

  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Post()
  create(@Body() dto: CreateLoteDto) {
    return this.lotesService.create(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @Get()
  findAll() {
    return this.lotesService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.lotesService.findOne(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateLoteDto) {
    return this.lotesService.update(id, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.lotesService.remove(id);
  }
}