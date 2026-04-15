---
name: n8n-workflow
description: |
  Create and manage n8n workflows that call OpenClaw Agents. Turn requirements into
  automated workflows: analyze → design → create on n8n → execute. Use when the user
  asks to: (1) create a workflow involving Agents, (2) automate a multi-Agent process,
  (3) set up scheduled/triggered Agent calls, (4) build an Agent orchestration pipeline.
  NOT for: simple single-Agent tasks that can be done with `openclaw agent` CLI directly.
---

# n8n Workflow Builder for OpenClaw Agents

## When to Use

- User wants to automate a process involving one or more Agents
- User wants scheduled/triggered Agent execution (cron, webhook, etc.)
- User wants to chain Agents (output of A → input of B)
- User wants to build a repeatable Agent orchestration pipeline

## Architecture

```
n8n (orchestrator)
  │
  ├── Webhook / Cron / Schedule node (trigger)
  │
  ├── HTTP Request node → Agent Proxy (:18800/agent)
  │     └── Calls: openclaw agent --agent <id> --message <text> --json
  │
  ├── Code node (parse/transform results)
  │
  └── Output: Feishu / Google Sheets / Email / next workflow
```

**Agent Proxy**: `node /tmp/agent-proxy.js` — lightweight HTTP wrapper around `openclaw agent` CLI.
- Endpoint: `POST http://127.0.0.1:18800/agent`
- Body: `{"agent": "<agent_id>", "message": "<prompt>", "thinking": "off"}`
- Response: `{"agent", "reply", "model", "provider", "status"}`

## Workflow Creation Process

### Step 1: Analyze Requirements

Ask the user:
1. What is the goal? (what should happen)
2. What triggers it? (webhook, schedule, manual, event)
3. Which Agent(s) should be called? (list from agents directory)
4. What happens with the result? (send to Feishu, save to sheet, etc.)

### Step 2: Design the Workflow

Map out nodes:
- **Trigger node**: Webhook / Schedule / Manual
- **Agent call node(s)**: HTTP Request → `http://127.0.0.1:18800/agent`
- **Processing node(s)**: Code node to parse/transform
- **Output node(s)**: Feishu message / Google Sheets / etc.

### Step 3: Create on n8n

Use n8n database API to insert the workflow:

```python
import sqlite3, json

conn = sqlite3.connect('~/.n8n/database.sqlite')
# ... insert into workflow_entity and shared_workflow
```

### Step 4: Test

Send a test request to the webhook endpoint:
```bash
curl -X POST http://localhost:5678/webhook/<path> \
  -H "Content-Type: application/json" \
  -d '{"agent":"main","message":"test"}'
```

## HTTP Request Node Configuration

For calling an Agent in n8n:

```json
{
  "method": "POST",
  "url": "http://127.0.0.1:18800/agent",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={\"agent\": \"{{ $json.body.agent || 'main' }}\", \"message\": \"{{ $json.body.message }}\"}",
  "options": {"timeout": 300000}
}
```

## Available Agents

See agents directory: `~/.openclaw/workspace/agents/` (211 agents across 91 categories).

Common agent IDs: `main`, `weekly-report`, `qa-functional`, `backend-architect`, etc.

## Reference

- Full agent proxy script: `scripts/agent-proxy.js`
- Minimal workflow JSON: `references/minimal-workflow.json`
- Workflow examples: `references/workflow-examples.md`
