import type { UserEvent } from "@ghostos/domain";
import type { WorkflowGraph, WorkflowRunState } from "@ghostos/workflow-engine";
import type {
  EventRepository,
  LogRepository,
  WorkflowRepository,
  WorkflowRunRepository
} from "../contracts/repositories.js";

export class InMemoryWorkflowRepository implements WorkflowRepository {
  private readonly workflows = new Map<string, WorkflowGraph>();

  async createWorkflow(graph: WorkflowGraph): Promise<void> {
    this.workflows.set(graph.id, graph);
  }

  async getWorkflow(workflowId: string): Promise<WorkflowGraph | null> {
    return this.workflows.get(workflowId) ?? null;
  }
}

export class InMemoryRunRepository implements WorkflowRunRepository {
  private readonly runs = new Map<string, WorkflowRunState>();

  async saveRunState(state: WorkflowRunState): Promise<void> {
    this.runs.set(state.runId, state);
  }

  async getRunState(runId: string): Promise<WorkflowRunState | null> {
    return this.runs.get(runId) ?? null;
  }
}

export class InMemoryEventRepository implements EventRepository {
  private readonly events: UserEvent[] = [];

  async saveEvent(event: UserEvent): Promise<void> {
    this.events.push(event);
  }

  async saveEvents(events: UserEvent[]): Promise<void> {
    this.events.push(...events);
  }

  async getRecentEvents(sessionId: string, limit: number): Promise<UserEvent[]> {
    return this.events.filter((event) => event.sessionId === sessionId).slice(-limit);
  }
}

export class InMemoryLogRepository implements LogRepository {
  private readonly logs = new Map<string, Array<{ timestamp: string; message: string; details?: unknown }>>();

  async append(runId: string, message: string, details?: unknown): Promise<void> {
    const current = this.logs.get(runId) ?? [];
    current.push({ timestamp: new Date().toISOString(), message, details });
    this.logs.set(runId, current);
  }

  async getLogs(runId: string): Promise<Array<{ timestamp: string; message: string; details?: unknown }>> {
    return this.logs.get(runId) ?? [];
  }
}
