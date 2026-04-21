import { RetryExhaustedError, TimeoutError, getLogger } from "@ghostos/shared";
import type { WorkflowGraph } from "../dag/workflow-graph.js";
import type { WorkflowNode } from "../dag/workflow-node.js";
import { getReadyNodes } from "./scheduler.js";
import type {
  ExecutionContext,
  NodeExecutor,
  NodeRunState,
  NodeRunStatus,
  WorkflowRunState
} from "./types.js";

export class WorkflowEngine {
  async execute(
    graph: WorkflowGraph,
    executor: NodeExecutor,
    context: ExecutionContext
  ): Promise<WorkflowRunState> {
    const logger = getLogger({ component: "workflow-engine", workflowId: graph.id, runId: context.runId });

    const runState: WorkflowRunState = {
      runId: context.runId,
      workflowId: graph.id,
      status: "running",
      startedAt: new Date().toISOString(),
      nodeStates: Object.fromEntries(
        graph.nodes.map((node) => [
          node.id,
          {
            nodeId: node.id,
            status: "pending" as NodeRunStatus,
            attempts: 0
          }
        ])
      )
    };

    while (true) {
      const readyNodes = getReadyNodes(
        graph,
        runState.nodeStates,
        (expression) => context.evaluateExpression?.(expression, graph.nodes[0]) ?? false,
        context.startNodeIds
      );

      if (readyNodes.length === 0) {
        break;
      }

      const chunk = readyNodes.slice(0, Math.max(1, context.maxConcurrency));
      await Promise.all(chunk.map((nodeId) => this.executeNodeWithRetry(graph.getNode(nodeId), executor, runState, context, logger)));
    }

    const failed = Object.values(runState.nodeStates).some((state) => state.status === "failed" || state.status === "timed_out");
    const unfinished = Object.values(runState.nodeStates).some((state) => state.status === "pending" || state.status === "running");

    runState.status = failed || unfinished ? "failed" : "succeeded";
    runState.finishedAt = new Date().toISOString();

    logger.info({ status: runState.status }, "Workflow execution complete");
    return runState;
  }

  private async executeNodeWithRetry(
    node: WorkflowNode,
    executor: NodeExecutor,
    runState: WorkflowRunState,
    context: ExecutionContext,
    logger: ReturnType<typeof getLogger>
  ): Promise<void> {
    const nodeState = runState.nodeStates[node.id];
    const retryPolicy = node.retryPolicy ?? context.defaultRetryPolicy;
    const timeoutMs = node.timeoutMs ?? context.defaultTimeoutMs;

    for (let attempt = 1; attempt <= retryPolicy.maxAttempts; attempt += 1) {
      nodeState.status = "running";
      nodeState.attempts = attempt;
      try {
        const result = await this.withTimeout(() => executor.executeNode(node, timeoutMs), timeoutMs);
        nodeState.status = "succeeded";
        nodeState.output = result;
        logger.info({ nodeId: node.id, attempt }, "Node succeeded");
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown node failure";
        nodeState.error = message;
        logger.error({ nodeId: node.id, attempt, error: message }, "Node execution failed");

        if (attempt === retryPolicy.maxAttempts) {
          nodeState.status = error instanceof TimeoutError ? "timed_out" : "failed";
          throw new RetryExhaustedError(`Node ${node.id} failed after ${attempt} attempts`, { error: message });
        }

        await this.sleep(retryPolicy.backoffMs * attempt);
      }
    }
  }

  private async withTimeout<T>(fn: () => Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) => {
        setTimeout(() => reject(new TimeoutError(`Node execution timed out after ${timeoutMs}ms`)), timeoutMs);
      })
    ]);
  }

  private async sleep(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}
