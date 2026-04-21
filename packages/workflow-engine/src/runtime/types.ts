import type { RetryPolicy, WorkflowNode } from "../dag/workflow-node.js";

export type NodeRunStatus =
  | "pending"
  | "running"
  | "succeeded"
  | "failed"
  | "skipped"
  | "timed_out";

export type WorkflowRunStatus = "pending" | "running" | "succeeded" | "failed";

export interface NodeRunState {
  nodeId: string;
  status: NodeRunStatus;
  attempts: number;
  error?: string;
  output?: unknown;
}

export interface WorkflowRunState {
  runId: string;
  workflowId: string;
  status: WorkflowRunStatus;
  nodeStates: Record<string, NodeRunState>;
  startedAt: string;
  finishedAt?: string;
}

export interface ExecutionContext {
  runId: string;
  workflowId: string;
  evaluateExpression?: (expression: string, node: WorkflowNode) => boolean;
  defaultRetryPolicy: RetryPolicy;
  defaultTimeoutMs: number;
  maxConcurrency: number;
  startNodeIds?: string[];
}

export interface NodeExecutor {
  executeNode(node: WorkflowNode, timeoutMs: number): Promise<unknown>;
}
