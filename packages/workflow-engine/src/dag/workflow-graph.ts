import { ValidationError } from "@ghostos/shared";
import type { WorkflowEdge } from "./workflow-edge.js";
import type { WorkflowNode } from "./workflow-node.js";

export class WorkflowGraph {
  private readonly nodeMap = new Map<string, WorkflowNode>();

  constructor(
    public readonly id: string,
    public readonly nodes: WorkflowNode[],
    public readonly edges: WorkflowEdge[]
  ) {
    for (const node of nodes) {
      if (this.nodeMap.has(node.id)) {
        throw new ValidationError(`Duplicate node id: ${node.id}`);
      }
      this.nodeMap.set(node.id, node);
    }

    this.validateReferences();
    this.validateAcyclic();
  }

  getNode(nodeId: string): WorkflowNode {
    const node = this.nodeMap.get(nodeId);
    if (!node) {
      throw new ValidationError(`Node not found: ${nodeId}`);
    }
    return node;
  }

  getDependencies(nodeId: string): WorkflowEdge[] {
    return this.edges.filter((edge) => edge.to === nodeId);
  }

  getOutgoing(nodeId: string): WorkflowEdge[] {
    return this.edges.filter((edge) => edge.from === nodeId);
  }

  getRootNodes(): WorkflowNode[] {
    return this.nodes.filter((node) => this.getDependencies(node.id).length === 0);
  }

  private validateReferences(): void {
    for (const edge of this.edges) {
      if (!this.nodeMap.has(edge.from) || !this.nodeMap.has(edge.to)) {
        throw new ValidationError(`Edge references unknown node: ${edge.from} -> ${edge.to}`);
      }
    }
  }

  private validateAcyclic(): void {
    const visited = new Set<string>();
    const active = new Set<string>();

    const visit = (nodeId: string): void => {
      if (active.has(nodeId)) {
        throw new ValidationError(`Cycle detected involving node: ${nodeId}`);
      }
      if (visited.has(nodeId)) {
        return;
      }

      active.add(nodeId);
      for (const edge of this.getOutgoing(nodeId)) {
        visit(edge.to);
      }
      active.delete(nodeId);
      visited.add(nodeId);
    };

    for (const node of this.nodes) {
      visit(node.id);
    }
  }
}
