import { Redis } from "ioredis";
import { getConfig, getLogger } from "@ghostos/shared";
import { RedisQueue } from "@ghostos/storage";

const config = getConfig();
const logger = getLogger({ component: "worker" });
const redis = new Redis(config.REDIS_URL);
const queue = new RedisQueue(redis, "ghostos:workflow-execution");

async function poll(): Promise<void> {
  // Simple polling worker baseline; evolve to blocking pop / dedicated queue library.
  const job = await queue.dequeue();
  if (job) {
    logger.info({ job }, "Dequeued workflow job");
  }
}

setInterval(() => {
  poll().catch((error) => {
    logger.error({ error }, "Worker poll failed");
  });
}, 500);
