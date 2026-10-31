import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDTO } from './dto/create-order.dto';

@Controller('orders')
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) { }

    // 2. API Tạo đơn hàng: POST /api/v1/orders
    @Post()
    async createOrder(@Body() dto: CreateOrderDTO) {
        return this.ordersService.create(dto);
    }

    @Get(':id')
    async getOrderById(@Param('id') id: string) {
        return this.ordersService.findById(id);
    }
}
