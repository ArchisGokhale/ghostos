import { z } from "zod";

export const eventBaseSchema = z.object({
  eventId: z.string().min(1),
  eventType: z.enum(["click", "input", "navigation"]),
  sessionId: z.string().min(1),
  userId: z.string().min(1).optional(),
  timestamp: z.string().datetime(),
  pageUrl: z.string().url(),
  selector: z.string().optional(),
  idempotencyKey: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({})
});

export const clickEventSchema = eventBaseSchema.extend({
  eventType: z.literal("click"),
  payload: z.object({
    button: z.enum(["left", "middle", "right"]).default("left"),
    text: z.string().optional()
  })
});

export const inputEventSchema = eventBaseSchema.extend({
  eventType: z.literal("input"),
  payload: z.object({
    value: z.string(),
    fieldName: z.string().optional()
  })
});

export const navigationEventSchema = eventBaseSchema.extend({
  eventType: z.literal("navigation"),
  payload: z.object({
    fromUrl: z.string().url().optional(),
    toUrl: z.string().url()
  })
});

export const userEventSchema = z.discriminatedUnion("eventType", [
  clickEventSchema,
  inputEventSchema,
  navigationEventSchema
]);

export const eventBatchSchema = z.object({
  mode: z.enum(["stream", "batch"]).default("batch"),
  events: z.array(userEventSchema).min(1)
});

export type UserEvent = z.infer<typeof userEventSchema>;
export type EventBatch = z.infer<typeof eventBatchSchema>;
