import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateOrderDTO } from './dto/create-order.dto';

@Injectable()
export class OrdersService {

    constructor(private readonly prisma: PrismaService) { }

    async create(dto: CreateOrderDTO) {
        const randomSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
        const orderCode = `ORDER-${Date.now()}-${randomSuffix}`;

        const order = await this.prisma.order.create({
            data: {
                orderCode,
                userId: dto.userId,
                amount: BigInt(dto.amount),
                currency: dto.currency ?? 'VND',
                description: dto.description,
            }
        });
        return {
            ...order,
            amount: Number(order.amount),
        };
    }

    async findById(id: string) {
        const order = await this.prisma.order.findUnique({
            where: { id },
            include: {
                payments: true,
            },
        });
        if (!order) {
            throw new NotFoundException(`Không tìm thấy đơn hàng với ID: ${id}`);
        }
        return {
            ...order,
            amount: Number(order.amount),
            payments: order.payments.map((p) => ({
                ...p,
                amount: Number(p.amount),
                feeAmount: Number(p.feeAmount),
                netAmount: p.netAmount ? Number(p.netAmount) : null,
            })),
        };
    }
}
