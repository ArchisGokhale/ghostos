import pino from "pino";

export type LogContext = {
  requestId?: string;
  workflowId?: string;
  runId?: string;
  nodeId?: string;
  sessionId?: string;
  component?: string;
};

export const baseLogger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  timestamp: pino.stdTimeFunctions.isoTime
});

export function getLogger(context: LogContext = {}) {
  return baseLogger.child(context);
}
