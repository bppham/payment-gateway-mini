import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleInit, OnModuleDestroy {
    constructor() {
        super({
            host: process.env.REDIS_HOST ?? 'localhost',
            port: Number(process.env.REDIS_PORT ?? 6379),
        });
    }

    onModuleInit() {
        this.on('connect', () => console.log('✅ Redis connected successfully'));
        this.on('error', (err) => console.error('❌ Redis connection error:', err));
    }

    async onModuleDestroy() {
        await this.quit();
    }
}
