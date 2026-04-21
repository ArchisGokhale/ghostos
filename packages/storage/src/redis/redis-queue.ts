import { Redis } from "ioredis";

export class RedisQueue {
  constructor(
    private readonly redis: Redis,
    private readonly queueName: string
  ) {}

  async enqueue(payload: unknown): Promise<void> {
    await this.redis.lpush(this.queueName, JSON.stringify(payload));
  }

  async dequeue(): Promise<unknown | null> {
    const raw = await this.redis.rpop(this.queueName);
    return raw ? JSON.parse(raw) : null;
  }
}
