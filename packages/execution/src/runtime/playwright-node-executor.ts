import { ExecutionError, getLogger } from "@ghostos/shared";
import type { NodeExecutor, WorkflowNode } from "@ghostos/workflow-engine";
import { PlaywrightClient } from "../playwright/playwright-client.js";

export interface PlaywrightExecutorOptions {
  headless: boolean;
  dryRun?: boolean;
}

export class PlaywrightNodeExecutor implements NodeExecutor {
  private readonly logger = getLogger({ component: "playwright-node-executor" });

  constructor(
    private readonly client: PlaywrightClient,
    private readonly options: PlaywrightExecutorOptions
  ) {}

  async bootstrap(): Promise<void> {
    if (this.options.dryRun) {
      this.logger.info("Dry-run mode enabled; browser bootstrap skipped");
      return;
    }
    await this.client.start();
  }

  async shutdown(): Promise<void> {
    if (!this.options.dryRun) {
      await this.client.stop();
    }
  }

  async executeNode(node: WorkflowNode): Promise<unknown> {
    this.logger.info({ nodeId: node.id, action: node.action }, "Executing node");

    if (this.options.dryRun) {
      return { dryRun: true, action: node.action, params: node.params };
    }

    const page = this.client.getPage();

    try {
      switch (node.action) {
        case "navigate":
          await page.goto(String(node.params.url), { waitUntil: "load" });
          return { ok: true };
        case "click":
          await page.click(String(node.params.selector));
          return { ok: true };
        case "input":
          await page.fill(String(node.params.selector), String(node.params.value));
          return { ok: true };
        case "submit":
          await page.click(String(node.params.selector));
          return { ok: true };
        case "waitFor":
          await page.waitForSelector(String(node.params.selector), {
            timeout: Number(node.params.timeoutMs ?? 5000)
          });
          return { ok: true };
        default:
          throw new ExecutionError(`Unsupported action: ${node.action}`);
      }
    } catch (error) {
      const screenshotPath = `artifacts/${node.id}-${Date.now()}.png`;
      await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);
      throw new ExecutionError(`Playwright node execution failed for ${node.id}`, {
        originalError: error,
        screenshotPath
      });
    }
  }
}
