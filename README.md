# GhostOS

Production-grade foundation for an autonomous workflow engine.

## Packages
- `@ghostos/shared`: logging, errors, config
- `@ghostos/domain`: event + intent contracts
- `@ghostos/workflow-engine`: DAG + orchestration runtime
- `@ghostos/execution`: Playwright action execution
- `@ghostos/storage`: Postgres and Redis abstractions
- `@ghostos/api`: Express REST API

## Quick start
```bash
npx pnpm@10.0.0 install
npx pnpm@10.0.0 typecheck
npx pnpm@10.0.0 --filter @ghostos/api dev
```

## API Endpoints
- POST /events/ingest
- POST /workflows
- POST /workflows/:id/execute
- GET /workflows/:workflowId/runs/:runId/logs
- POST /workflows/sample/register

## Sample execution
1. Register sample DAG with POST /workflows/sample/register.
2. Execute with POST /workflows/sample/register then POST /workflows/sample-login-form-workflow/execute.
3. Fetch run logs with GET /workflows/sample-login-form-workflow/runs/:runId/logs.
