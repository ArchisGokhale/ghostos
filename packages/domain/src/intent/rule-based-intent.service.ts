import type { UserEvent } from "../events/event.schema.js";
import type { IntentProvider } from "./intent-provider.interface.js";
import type { InferredIntent, IntentInferenceResult } from "./intent.types.js";

export class RuleBasedIntentService implements IntentProvider {
  constructor(private readonly contextWindow = 20) {}

  async infer(events: UserEvent[]): Promise<IntentInferenceResult> {
    const window = events.slice(-this.contextWindow);
    const sessionId = window.at(-1)?.sessionId ?? "unknown";
    const intents: InferredIntent[] = [];

    if (window.some((event) => event.eventType === "input" && event.payload.fieldName?.toLowerCase().includes("password"))) {
      intents.push({ intent: "AUTHENTICATE", confidence: 0.82, evidence: window });
    }

    if (window.some((event) => event.eventType === "navigation")) {
      intents.push({ intent: "NAVIGATE", confidence: 0.8, evidence: window });
    }

    if (window.filter((event) => event.eventType === "input").length >= 2) {
      intents.push({ intent: "FILL_FORM", confidence: 0.78, evidence: window });
    }

    if (
      window.some((event) => event.eventType === "click" && event.selector?.toLowerCase().includes("submit")) ||
      window.some((event) => event.eventType === "click" && event.payload.text?.toLowerCase().includes("submit"))
    ) {
      intents.push({ intent: "SUBMIT_FORM", confidence: 0.86, evidence: window });
    }

    if (intents.length === 0) {
      intents.push({ intent: "UNKNOWN", confidence: 0.4, evidence: window });
    }

    return {
      sessionId,
      windowSize: window.length,
      intents
    };
  }
}
