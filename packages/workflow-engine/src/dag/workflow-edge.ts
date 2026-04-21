export type BranchType = "always" | "onSuccess" | "onFailure" | "expression";

export interface WorkflowEdge {
  from: string;
  to: string;
  branch: BranchType;
  expression?: string;
}
