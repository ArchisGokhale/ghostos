export type NodeActionType = "navigate" | "click" | "input" | "submit" | "waitFor";

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
}

export interface WorkflowNode {
  id: string;
  name: string;
  action: NodeActionType;
  params: Record<string, unknown>;
  retryPolicy?: RetryPolicy;
  timeoutMs?: number;
}
