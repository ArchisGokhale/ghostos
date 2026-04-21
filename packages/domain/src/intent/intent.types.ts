import type { UserEvent } from "../events/event.schema.js";

export type InferredIntentType =
  | "AUTHENTICATE"
  | "NAVIGATE"
  | "FILL_FORM"
  | "SUBMIT_FORM"
  | "UNKNOWN";

export interface InferredIntent {
  intent: InferredIntentType;
  confidence: number;
  evidence: UserEvent[];
}

export interface IntentInferenceResult {
  sessionId: string;
  windowSize: number;
  intents: InferredIntent[];
}
