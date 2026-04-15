# Workflow Examples

## 1. Single Agent Call (Minimal)

```
Webhook → HTTP Request(:18800/agent) → Code(parse) → Response
```

Use: Call one Agent and return its reply.

## 2. Multi-Agent Parallel

```
Webhook → Split In Batches
  ├── Agent A (HTTP :18800/agent, agent="qa-functional")
  ├── Agent B (HTTP :18800/agent, agent="backend-architect")
  └── Agent C (HTTP :18800/agent, agent="frontend-architect")
  → Merge → Code(aggregate results) → Feishu send
```

Use: Send the same question to multiple Agents and combine their answers.

## 3. Agent Chain (Sequential)

```
Webhook → Agent A (分析需求)
  → Code(extract key points)
  → Agent B (根据分析结果生成方案)
  → Code(format output)
  → Feishu create doc
```

Use: Agent B depends on Agent A's output.

## 4. Scheduled Daily Report

```
Schedule (cron: 0 9 * * 1-5) → HTTP Request(:18800/agent)
  → Code(parse) → Feishu send to group
```

Use: Automatic daily report collection at 9 AM.

## 5. Feishu Message → Agent → Reply

```
Feishu Webhook → Code(extract message + sender)
  → HTTP Request(:18800/agent, message=extracted text)
  → Code(format reply)
  → Feishu send (reply to original chat)
```

Use: Group chat bot — user says something, Agent replies.

## n8n HTTP Request Node Config

```json
{
  "method": "POST",
  "url": "http://127.0.0.1:18800/agent",
  "sendBody": true,
  "specifyBody": "json",
  "jsonBody": "={\"agent\":\"main\",\"message\":\"{{ $json.message }}\"}",
  "options": {"timeout": 300000}
}
```

## Creating Workflows via Database

```python
import sqlite3, json, secrets
conn = sqlite3.connect('~/.n8n/database.sqlite')
c = conn.cursor()
wf_id = secrets.token_urlsafe(16)[:16]
c.execute("""
    INSERT INTO workflow_entity
    (id, name, active, nodes, connections, settings, staticData, versionId,
     createdAt, updatedAt)
    VALUES (?, ?, 0, ?, ?, '{}', '{}', '1',
            STRFTIME('%Y-%m-%d %H:%M:%f','NOW'),
            STRFTIME('%Y-%m-%d %H:%M:%f','NOW'))
""", (wf_id, name, json.dumps(nodes), json.dumps(connections)))
# Add to shared_workflow
c.execute("SELECT id FROM project LIMIT 1")
proj = c.fetchone()
if proj:
    c.execute("""
        INSERT INTO shared_workflow (workflowId, projectId, role)
        VALUES (?, ?, 'workflow:owner')
    """, (wf_id, proj[0]))
conn.commit()
conn.close()
```
