import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards, } from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('providers')
export class ProvidersController {
    constructor(private readonly providersService: ProvidersService) {}

    @UseGuards(RolesGuard)
    @Roles(Rol.ADMINISTRADOR)
    @Post()
    create(@Body() dto: CreateProviderDto) {
        return this.providersService.create(dto);
    }

    @UseGuards(RolesGuard)
    @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
    @Get()
    findAll() {
        return this.providersService.findAll();
    }

    @UseGuards(RolesGuard)
    @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.providersService.findOne(id);
    }

    @UseGuards(RolesGuard)
    @Roles(Rol.ADMINISTRADOR)
    @Patch(':id')
    update(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: UpdateProviderDto,
    ) {
        return this.providersService.update(id, dto);
    }

    @UseGuards(RolesGuard)
    @Roles(Rol.ADMINISTRADOR)
    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.providersService.remove(id);
    }
}
