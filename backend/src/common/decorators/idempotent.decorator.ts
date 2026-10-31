import { SetMetadata } from '@nestjs/common';

export const IDEMPOTENT_KEY = 'IDEMPOTENT_KEY';

export interface IdempotentOptions {
    ttl?: number; // Thời gian lưu cache (tính bằng giây), mặc định 24h = 86400s
}

export const Idempotent = (options: IdempotentOptions = { ttl: 86400 }) =>
    SetMetadata(IDEMPOTENT_KEY, options);
