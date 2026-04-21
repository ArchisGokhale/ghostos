import express from "express";
import type { Express } from "express";
import { getLogger } from "@ghostos/shared";
import {
  InMemoryEventRepository,
  InMemoryLogRepository,
  InMemoryRunRepository,
  InMemoryWorkflowRepository
} from "@ghostos/storage";
import { GhostOSService } from "./services/ghostos.service.js";
import { sampleWorkflowEdges, sampleWorkflowNodes } from "./sample/sample-workflow.js";

const logger = getLogger({ component: "api" });

const workflowRepo = new InMemoryWorkflowRepository();
const runRepo = new InMemoryRunRepository();
const eventRepo = new InMemoryEventRepository();
const logRepo = new InMemoryLogRepository();

const service = new GhostOSService(workflowRepo, runRepo, eventRepo, logRepo);

export const app: Express = express();
app.use(express.json({ limit: "2mb" }));

app.post("/events/ingest", async (req, res) => {
  try {
    const result = await service.ingestEvents(req.body);
    res.status(202).json(result);
  } catch (error) {
    logger.error({ error }, "Failed to ingest events");
    res.status(400).json({ error: error instanceof Error ? error.message : "Unknown error" });
  }
});

app.post("/workflows", async (req, res) => {
  try {
    const body = req.body as { workflowId?: string; nodes: unknown[]; edges: unknown[] };
    const workflow = await service.createWorkflow({
      workflowId: body.workflowId,
      nodes: body.nodes as never,
      edges: body.edges as never
    });
    res.status(201).json({ workflowId: workflow.id, nodeCount: workflow.nodes.length });
  } catch (error) {
    logger.error({ error }, "Failed to create workflow");
    res.status(400).json({ error: error instanceof Error ? error.message : "Unknown error" });
  }
});

app.post("/workflows/:id/execute", async (req, res) => {
  try {
    const runState = await service.executeWorkflow({
      workflowId: req.params.id,
      dryRun: req.body?.dryRun ?? true,
      maxConcurrency: req.body?.maxConcurrency,
      startNodeIds: req.body?.startNodeIds
    });
    res.status(202).json(runState);
  } catch (error) {
    logger.error({ error }, "Failed to execute workflow");
    res.status(400).json({ error: error instanceof Error ? error.message : "Unknown error" });
  }
});

app.get("/workflows/:workflowId/runs/:runId/logs", async (req, res) => {
  try {
    const logs = await service.getRunLogs(req.params.runId);
    res.status(200).json({ runId: req.params.runId, logs });
  } catch (error) {
    logger.error({ error }, "Failed to fetch logs");
    res.status(400).json({ error: error instanceof Error ? error.message : "Unknown error" });
  }
});

app.post("/workflows/sample/register", async (_req, res) => {
  try {
    const workflow = await service.createWorkflow({
      workflowId: "sample-login-form-workflow",
      nodes: sampleWorkflowNodes,
      edges: sampleWorkflowEdges
    });
    res.status(201).json({ workflowId: workflow.id, nodeCount: workflow.nodes.length });
  } catch (error) {
    logger.error({ error }, "Failed to register sample workflow");
    res.status(400).json({ error: error instanceof Error ? error.message : "Unknown error" });
  }
});
