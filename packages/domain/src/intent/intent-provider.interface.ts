import type { UserEvent } from "../events/event.schema.js";
import type { IntentInferenceResult } from "./intent.types.js";

export interface IntentProvider {
  infer(events: UserEvent[]): Promise<IntentInferenceResult>;
}
