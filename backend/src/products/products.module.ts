import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { HistorialPreciosModule } from '../historial-precios/historial-precios.module';

@Module({
  imports: [HistorialPreciosModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
