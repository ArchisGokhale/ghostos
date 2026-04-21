import type { UserEvent } from "@ghostos/domain";
import type { WorkflowGraph, WorkflowRunState } from "@ghostos/workflow-engine";

export interface WorkflowRepository {
  createWorkflow(graph: WorkflowGraph): Promise<void>;
  getWorkflow(workflowId: string): Promise<WorkflowGraph | null>;
}

export interface WorkflowRunRepository {
  saveRunState(state: WorkflowRunState): Promise<void>;
  getRunState(runId: string): Promise<WorkflowRunState | null>;
}

export interface EventRepository {
  saveEvent(event: UserEvent): Promise<void>;
  saveEvents(events: UserEvent[]): Promise<void>;
  getRecentEvents(sessionId: string, limit: number): Promise<UserEvent[]>;
}

export interface LogRepository {
  append(runId: string, message: string, details?: unknown): Promise<void>;
  getLogs(runId: string): Promise<Array<{ timestamp: string; message: string; details?: unknown }>>;
}
