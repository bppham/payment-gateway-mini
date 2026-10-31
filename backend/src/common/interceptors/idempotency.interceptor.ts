import {
    BadRequestException,
    CallHandler,
    ConflictException,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { RedisService } from '../redis/redis.service';
import { IDEMPOTENT_KEY, IdempotentOptions } from '../decorators/idempotent.decorator';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
    constructor(
        private readonly reflector: Reflector,
        private readonly redis: RedisService,
    ) { }

    async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
        // 1. Kiểm tra xem Controller/Method này có gắn @Idempotent() không
        const options = this.reflector.get<IdempotentOptions>(
            IDEMPOTENT_KEY,
            context.getHandler(),
        );

        // Nếu không gắn @Idempotent() thì cho request đi qua bình thường
        if (!options) {
            return next.handle();
        }

        const request = context.switchToHttp().getRequest();
        const idempotencyKey = request.headers['idempotency-key'];

        // 2. Bắt buộc client phải gửi Header này
        if (!idempotencyKey) {
            throw new BadRequestException('Bắt buộc phải có header "idempotency-key" để thực hiện thanh toán');
        }

        const redisKey = `idemp:${idempotencyKey}`;
        const ttl = options.ttl ?? 86400;

        // 3. Kiểm tra trong Redis
        const cachedData = await this.redis.get(redisKey);

        // TRƯỜNG HỢP A: Đang có tiến trình khác xử lý cùng key này (Spam click liên tục)
        if (cachedData === 'PROCESSING') {
            throw new ConflictException(
                'Giao dịch đang được xử lý, vui lòng không gửi lại liên tục!',
            );
        }

        // TRƯỜNG HỢP B: Đã từng xử lý thành công trước đó (Trả về ngay kết quả cũ từ Redis)
        if (cachedData) {
            console.log(`⚡ [Idempotency] Cache hit for key: ${idempotencyKey}`);
            const parsed = JSON.parse(cachedData);
            // Dùng RxJS `of(...)` để trả về ngay lập tức, ngắt không cho chạy xuống Controller/DB
            return of(parsed);
        }

        // TRƯỜNG HỢP C: Request mới tinh -> Đặt Lock "PROCESSING" (hết hạn sau 120s phòng crash)
        await this.redis.set(redisKey, 'PROCESSING', 'EX', 120);

        return next.handle().pipe(
            // Khi Controller xử lý thành công: Lưu kết quả vào Redis
            tap(async (response) => {
                await this.redis.set(redisKey, JSON.stringify(response), 'EX', ttl);
            }),
            // Nếu Controller bị lỗi (ví dụ lỗi 400 validation): Xóa Lock để khách có thể gửi lại
            catchError(async (err) => {
                await this.redis.del(redisKey);
                throw err;
            }),
        );
    }
}
