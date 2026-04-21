import type { WorkflowEdge, WorkflowNode } from "@ghostos/workflow-engine";

export const sampleWorkflowNodes: WorkflowNode[] = [
  {
    id: "login",
    name: "Log in",
    action: "input",
    params: { selector: "#username", value: "demo-user" },
    retryPolicy: { maxAttempts: 2, backoffMs: 200 },
    timeoutMs: 3000
  },
  {
    id: "loginPassword",
    name: "Enter password",
    action: "input",
    params: { selector: "#password", value: "demo-password" },
    retryPolicy: { maxAttempts: 2, backoffMs: 200 },
    timeoutMs: 3000
  },
  {
    id: "submitLogin",
    name: "Submit login",
    action: "submit",
    params: { selector: "button[type='submit']" },
    retryPolicy: { maxAttempts: 2, backoffMs: 200 },
    timeoutMs: 3000
  },
  {
    id: "navigate",
    name: "Navigate to form",
    action: "navigate",
    params: { url: "https://example.com/form" },
    retryPolicy: { maxAttempts: 3, backoffMs: 250 },
    timeoutMs: 5000
  },
  {
    id: "fillForm",
    name: "Fill form",
    action: "input",
    params: { selector: "#fullName", value: "Ghost User" },
    retryPolicy: { maxAttempts: 2, backoffMs: 250 },
    timeoutMs: 3000
  },
  {
    id: "submitForm",
    name: "Submit form",
    action: "submit",
    params: { selector: "#submitForm" },
    retryPolicy: { maxAttempts: 2, backoffMs: 250 },
    timeoutMs: 3000
  }
];

export const sampleWorkflowEdges: WorkflowEdge[] = [
  { from: "login", to: "loginPassword", branch: "onSuccess" },
  { from: "loginPassword", to: "submitLogin", branch: "onSuccess" },
  { from: "submitLogin", to: "navigate", branch: "onSuccess" },
  { from: "submitLogin", to: "navigate", branch: "expression", expression: "challengeDetected == false" },
  { from: "navigate", to: "fillForm", branch: "onSuccess" },
  { from: "fillForm", to: "submitForm", branch: "onSuccess" }
];
