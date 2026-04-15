# n8n Workflow Builder for OpenClaw Agents

> [🇨🇳 中文文档](README.zh-CN.md)

Turn your OpenClaw Agents into an automated workflow system using n8n.

## 🚀 Quick Start

### Option A: Install as OpenClaw Skill (Recommended)

```bash
# Via ClawHub (recommended, after login)
clawhub login
clawhub install n8n-workflow

# Or manually
git clone https://github.com/JingWang-Star996/n8n-openclaw-workflow.git
cp -r n8n-openclaw-workflow ~/.openclaw/workspace/skills/n8n-workflow
```

### Option B: Use Standalone

```bash
# 1. Install n8n
npm install n8n -g

# 2. Start n8n (runs on http://localhost:5678)
n8n start

# 3. Start the Agent Proxy (runs on http://127.0.0.1:18800)
node scripts/agent-proxy.js

# 4. Import the workflow into n8n
#    Open http://localhost:5678 → Import → references/minimal-workflow.json

# 5. Test it
curl -X POST http://localhost:5678/webhook/openclaw-agent \
  -H "Content-Type: application/json" \
  -d '{"agent":"main","message":"hello"}'
```

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        n8n                              │
│  (Workflow Orchestrator)                                │
│                                                         │
│  Trigger → Agent Call → Process → Output                │
│  (Webhook/Cron)  (HTTP)     (Code)  (Feishu/Sheet/...) │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP POST
                        ▼
┌─────────────────────────────────────────────────────────┐
│               Agent Proxy (:18800)                       │
│  Wraps `openclaw agent` CLI as HTTP API                 │
│  POST /agent {"agent":"main","message":"..."}           │
└───────────────────────┬─────────────────────────────────┘
                        │ CLI call
                        ▼
┌─────────────────────────────────────────────────────────┐
│                  OpenClaw Agent                          │
│  211+ Agents available                                  │
│  main, qa-functional, backend-architect, etc.           │
└─────────────────────────────────────────────────────────┘
```

## 📦 What's Included

| File | Purpose |
|------|---------|
| `SKILL.md` | OpenClaw Skill definition — tells AI when and how to use this |
| `scripts/agent-proxy.js` | Lightweight HTTP wrapper around `openclaw agent` CLI |
| `references/minimal-workflow.json` | Ready-to-import n8n workflow (3 nodes) |
| `references/workflow-examples.md` | 5 workflow patterns: single, parallel, chain, scheduled, chatbot |

## 🔧 Agent Proxy API

The proxy exposes a simple REST endpoint:

### POST `/agent`

Call any OpenClaw Agent via HTTP.

**Request:**
```json
{
  "agent": "main",
  "message": "Summarize today's meetings",
  "thinking": "off"
}
```

**Response:**
```json
{
  "agent": "main",
  "reply": "Today you have 3 meetings...",
  "model": "qwen3.6-plus",
  "provider": "bailian",
  "status": "success"
}
```

### GET `/health`

Health check endpoint.

**Response:**
```json
{"status": "ok", "port": 18800}
```

## 📋 n8n System Guide

### What is n8n?

n8n is an open-source workflow automation engine. Think of it as a visual programming tool where each node is a step in your process.

### Why n8n + OpenClaw?

| OpenClaw alone | OpenClaw + n8n |
|---------------|----------------|
| User must message each Agent manually | Automated triggers (schedule, webhook, event) |
| No retry on failure | Built-in error handling and retry |
| Results displayed in chat only | Route to Feishu, Google Sheets, email, databases |
| Linear: one task at a time | Parallel execution, conditional branching |

### n8n Node Types

| Node | Purpose |
|------|---------|
| **Webhook** | Receive HTTP requests (external trigger) |
| **Schedule** | Run on cron schedule (time-based trigger) |
| **HTTP Request** | Call APIs — this is how we call the Agent proxy |
| **Code** | Transform data with JavaScript/Python |
| **If/Switch** | Conditional branching |
| **Merge** | Combine parallel execution results |
| **Split In Batches** | Process items in groups |

### Common Workflow Patterns

**1. Single Agent Call**
```
Webhook → HTTP Request(:18800/agent) → Code(parse) → Respond
```

**2. Multi-Agent Parallel**
```
Webhook → Split → Agent A ──┐
                            ├→ Merge → Code(aggregate) → Feishu
              Agent B ──┤
              Agent C ──┘
```

**3. Agent Chain (Sequential)**
```
Webhook → Agent A(analyze) → Code(extract) → Agent B(design) → Feishu doc
```

**4. Scheduled Task**
```
Schedule(0 9 * * 1-5) → Agent(collect report) → Code(format) → Feishu group
```

**5. Chatbot**
```
Feishu Webhook → Code(extract msg) → Agent(reply) → Code(format) → Feishu reply
```

### Creating Workflows in n8n

**Via UI:** Open `http://localhost:5678` → Import JSON → Activate

**Via Database:** See `references/workflow-examples.md` for Python code to insert workflows directly into n8n's SQLite database.

## 📁 Project Structure

```
n8n-openclaw-workflow/
├── README.md              ← English docs (you are here)
├── README.zh-CN.md        ← Chinese docs
├── SKILL.md               ← OpenClaw Skill definition
├── scripts/
│   └── agent-proxy.js     ← HTTP proxy for openclaw agent CLI
└── references/
    ├── minimal-workflow.json    ← Import this into n8n
    └── workflow-examples.md     ← 5 workflow patterns + DB code
```

## 🛠️ Troubleshooting

| Problem | Solution |
|---------|----------|
| n8n won't start | Check Node.js version (requires >= 18) |
| Proxy returns error | Make sure `openclaw` CLI is in PATH |
| Webhook 404 | Make sure the workflow is activated in n8n |
| Agent timeout | Increase timeout in HTTP Request node options (default 300s) |

## 📄 License

MIT
