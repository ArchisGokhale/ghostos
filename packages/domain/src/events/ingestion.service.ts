import { ValidationError } from "@ghostos/shared";
import { eventBatchSchema, type EventBatch, type UserEvent, userEventSchema } from "./event.schema.js";

export interface EventStore {
  save(event: UserEvent): Promise<void>;
  saveMany(events: UserEvent[]): Promise<void>;
  findRecentBySession(sessionId: string, limit: number): Promise<UserEvent[]>;
}

export interface EventStreamPublisher {
  publish(events: UserEvent[]): Promise<void>;
}

export class EventIngestionService {
  constructor(
    private readonly store: EventStore,
    private readonly publisher?: EventStreamPublisher
  ) {}

  async ingestOne(input: unknown, publish = true): Promise<UserEvent> {
    const parsed = userEventSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Invalid event payload", parsed.error.flatten());
    }

    await this.store.save(parsed.data);
    if (publish && this.publisher) {
      await this.publisher.publish([parsed.data]);
    }

    return parsed.data;
  }

  async ingestBatch(input: unknown, publish = true): Promise<EventBatch> {
    const parsed = eventBatchSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Invalid event batch payload", parsed.error.flatten());
    }

    await this.store.saveMany(parsed.data.events);
    if (publish && this.publisher) {
      await this.publisher.publish(parsed.data.events);
    }

    return parsed.data;
  }
}
