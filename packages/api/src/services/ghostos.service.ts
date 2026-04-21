import { randomUUID } from "node:crypto";
import {
  EventIngestionService,
  RuleBasedIntentService,
  type EventStore,
  type UserEvent
} from "@ghostos/domain";
import { PlaywrightClient, PlaywrightNodeExecutor } from "@ghostos/execution";
import { getLogger } from "@ghostos/shared";
import type {
  EventRepository,
  LogRepository,
  WorkflowRepository,
  WorkflowRunRepository
} from "@ghostos/storage";
import { WorkflowEngine, WorkflowGraph, type WorkflowEdge, type WorkflowNode } from "@ghostos/workflow-engine";

class EventStoreAdapter implements EventStore {
  constructor(private readonly events: EventRepository) {}

  async save(event: UserEvent): Promise<void> {
    await this.events.saveEvent(event);
  }

  async saveMany(events: UserEvent[]): Promise<void> {
    await this.events.saveEvents(events);
  }

  async findRecentBySession(sessionId: string, limit: number): Promise<UserEvent[]> {
    return this.events.getRecentEvents(sessionId, limit);
  }
}

export class GhostOSService {
  private readonly logger = getLogger({ component: "ghostos-service" });
  private readonly ingestion: EventIngestionService;
  private readonly intentInference = new RuleBasedIntentService(30);
  private readonly workflowEngine = new WorkflowEngine();

  constructor(
    private readonly workflowRepo: WorkflowRepository,
    private readonly runRepo: WorkflowRunRepository,
    private readonly eventRepo: EventRepository,
    private readonly logRepo: LogRepository
  ) {
    this.ingestion = new EventIngestionService(new EventStoreAdapter(eventRepo));
  }

  async ingestEvents(payload: unknown): Promise<unknown> {
    if (typeof payload === "object" && payload !== null && "events" in payload) {
      const batch = await this.ingestion.ingestBatch(payload);
      const recent = await this.eventRepo.getRecentEvents(batch.events[0].sessionId, 30);
      const inferred = await this.intentInference.infer(recent);
      return { mode: "batch", count: batch.events.length, inferred };
    }

    const event = await this.ingestion.ingestOne(payload);
    const recent = await this.eventRepo.getRecentEvents(event.sessionId, 30);
    const inferred = await this.intentInference.infer(recent);
    return { mode: "single", event, inferred };
  }

  async createWorkflow(input: { workflowId?: string; nodes: WorkflowNode[]; edges: WorkflowEdge[] }): Promise<WorkflowGraph> {
    const graph = new WorkflowGraph(input.workflowId ?? randomUUID(), input.nodes, input.edges);
    await this.workflowRepo.createWorkflow(graph);
    this.logger.info({ workflowId: graph.id, nodeCount: graph.nodes.length }, "Workflow created");
    return graph;
  }

  async executeWorkflow(input: {
    workflowId: string;
    dryRun?: boolean;
    startNodeIds?: string[];
    maxConcurrency?: number;
  }) {
    const workflow = await this.workflowRepo.getWorkflow(input.workflowId);
    if (!workflow) {
      throw new Error(`Workflow not found: ${input.workflowId}`);
    }

    const runId = randomUUID();
    const client = new PlaywrightClient(true);
    const executor = new PlaywrightNodeExecutor(client, { headless: true, dryRun: input.dryRun ?? true });
    await executor.bootstrap();

    await this.logRepo.append(runId, "Workflow execution started", { workflowId: workflow.id });

    try {
      const runState = await this.workflowEngine.execute(workflow, executor, {
        workflowId: workflow.id,
        runId,
        defaultRetryPolicy: { maxAttempts: 3, backoffMs: 200 },
        defaultTimeoutMs: 7000,
        maxConcurrency: input.maxConcurrency ?? 2,
        startNodeIds: input.startNodeIds,
        evaluateExpression: (expression) => expression === "challengeDetected == true" ? false : true
      });

      await this.runRepo.saveRunState(runState);
      await this.logRepo.append(runId, "Workflow execution completed", { status: runState.status });
      return runState;
    } catch (error) {
      await this.logRepo.append(runId, "Workflow execution failed", {
        error: error instanceof Error ? error.message : "Unknown error"
      });
      throw error;
    } finally {
      await executor.shutdown();
    }
  }

  async getRunLogs(runId: string) {
    return this.logRepo.getLogs(runId);
  }
}
