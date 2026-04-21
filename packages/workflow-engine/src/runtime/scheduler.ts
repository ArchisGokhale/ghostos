import type { WorkflowGraph } from "../dag/workflow-graph.js";
import type { WorkflowEdge } from "../dag/workflow-edge.js";
import type { NodeRunState } from "./types.js";

function isDependencySatisfied(
  edge: WorkflowEdge,
  state: NodeRunState,
  evaluateExpression?: (expression: string) => boolean
): boolean {
  if (edge.branch === "always") {
    return state.status === "succeeded";
  }
  if (edge.branch === "onSuccess") {
    return state.status === "succeeded";
  }
  if (edge.branch === "onFailure") {
    return state.status === "failed" || state.status === "timed_out";
  }
  if (edge.branch === "expression") {
    return state.status === "succeeded" && !!edge.expression && !!evaluateExpression?.(edge.expression);
  }
  return false;
}

export function getReadyNodes(
  graph: WorkflowGraph,
  nodeStates: Record<string, NodeRunState>,
  evaluateExpression?: (expression: string) => boolean,
  startNodeIds?: string[]
): string[] {
  const candidateNodes = startNodeIds?.length
    ? graph.nodes.filter((node) => startNodeIds.includes(node.id))
    : graph.nodes;

  return candidateNodes
    .filter((node) => nodeStates[node.id]?.status === "pending")
    .filter((node) => {
      const dependencies = graph.getDependencies(node.id);
      if (dependencies.length === 0) {
        return true;
      }

      return dependencies.every((edge) => {
        const sourceState = nodeStates[edge.from];
        if (!sourceState) {
          return false;
        }
        return isDependencySatisfied(edge, sourceState, evaluateExpression);
      });
    })
    .map((node) => node.id);
}
