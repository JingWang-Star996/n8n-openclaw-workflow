# n8n + OpenClaw Agent 工作流系统

> [🇬🇧 English Documentation](README.md)

用 n8n 将 OpenClaw Agent 编排成自动化工作流。

## 🚀 快速开始

### 方式 A：安装为 OpenClaw Skill（推荐）

```bash
# 通过 ClawHub 安装（推荐，需先登录）
clawhub login
clawhub install n8n-workflow

# 或手动安装
git clone https://github.com/JingWang-Star996/n8n-openclaw-workflow.git
cp -r n8n-openclaw-workflow ~/.openclaw/workspace/skills/n8n-workflow
```

### 方式 B：独立使用

```bash
# 1. 安装 n8n
npm install n8n -g

# 2. 启动 n8n（运行在 http://localhost:5678）
n8n start

# 3. 启动 Agent 代理（运行在 http://127.0.0.1:18800）
node scripts/agent-proxy.js

# 4. 导入工作流到 n8n
#    打开 http://localhost:5678 → 导入 → references/minimal-workflow.json

# 5. 测试
curl -X POST http://localhost:5678/webhook/openclaw-agent \
  -H "Content-Type: application/json" \
  -d '{"agent":"main","message":"你好"}'
```

## 🏗️ 系统架构

```
┌─────────────────────────────────────────────────────────┐
│                        n8n                              │
│  （工作流编排引擎）                                       │
│                                                         │
│  触发器 → 调用Agent → 数据处理 → 输出                   │
│  (Webhook/定时)   (HTTP)    (代码)  (飞书/表格/...)     │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP POST
                        ▼
┌─────────────────────────────────────────────────────────┐
│               Agent 代理 (:18800)                         │
│  将 openclaw agent CLI 包装为 HTTP API                   │
│  POST /agent {"agent":"main","message":"..."}           │
└───────────────────────┬─────────────────────────────────┘
                        │ CLI 调用
                        ▼
┌─────────────────────────────────────────────────────────┐
│                  OpenClaw Agent                          │
│  211+ Agent 可用                                        │
│  main, qa-functional, backend-architect, 等              │
└─────────────────────────────────────────────────────────┘
```

## 📦 包含内容

| 文件 | 用途 |
|------|------|
| `SKILL.md` | OpenClaw Skill 定义 — 告诉 AI 何时以及如何使用 |
| `scripts/agent-proxy.js` | 轻量级 HTTP 代理，封装 `openclaw agent` CLI |
| `references/minimal-workflow.json` | 可直接导入 n8n 的工作流（3 个节点） |
| `references/workflow-examples.md` | 5 种工作流模式：单个、并行、串行、定时、聊天机器人 |

## 🔧 Agent 代理 API

代理暴露简单的 REST 端点：

### POST `/agent`

通过 HTTP 调用任意 OpenClaw Agent。

**请求：**
```json
{
  "agent": "main",
  "message": "总结今天的会议",
  "thinking": "off"
}
```

**响应：**
```json
{
  "agent": "main",
  "reply": "今天你有 3 个会议...",
  "model": "qwen3.6-plus",
  "provider": "bailian",
  "status": "success"
}
```

### GET `/health`

健康检查端点。

**响应：**
```json
{"status": "ok", "port": 18800}
```

## 📋 n8n 系统详解

### 什么是 n8n？

n8n 是一个开源工作流自动化引擎。可以理解为一个可视化编程工具，每个节点是流程中的一个步骤。

### 为什么需要 n8n + OpenClaw？

| 只用 OpenClaw | OpenClaw + n8n |
|--------------|----------------|
| 用户必须手动给每个 Agent 发消息 | 自动触发（定时、Webhook、事件） |
| 失败后没有重试 | 内置错误处理和自动重试 |
| 结果只显示在聊天中 | 可路由到飞书、Google Sheets、邮件、数据库 |
| 线性执行：一次一个任务 | 并行执行、条件分支 |

### OpenClaw vs n8n 的定位

- **OpenClaw spawn** = 项目经理（根据情况动态决定派谁去干什么）
- **n8n** = 工厂流水线（什么时间、什么条件、做什么事，流程固定）

两者互补：流水线负责触发和容错，项目经理负责动态调度。

### n8n 节点类型

| 节点 | 用途 |
|------|------|
| **Webhook** | 接收 HTTP 请求（外部触发） |
| **Schedule** | 定时执行（Cron 表达式） |
| **HTTP Request** | 调用 API — 这就是我们调 Agent 代理的方式 |
| **Code** | 用 JavaScript/Python 处理数据 |
| **If/Switch** | 条件分支 |
| **Merge** | 合并并行执行结果 |
| **Split In Batches** | 分批处理 |

### 常见工作流模式

**1. 单个 Agent 调用**
```
Webhook → HTTP 请求(:18800/agent) → 代码(解析) → 响应
```

**2. 多 Agent 并行**
```
Webhook → 拆分 → Agent A ──┐
                           ├→ 合并 → 代码(汇总) → 飞书
             Agent B ──┤
             Agent C ──┘
```

**3. Agent 串行链**
```
Webhook → Agent A(分析) → 代码(提取) → Agent B(设计) → 飞书文档
```

**4. 定时任务**
```
定时(每工作日9:00) → Agent(收集日报) → 代码(格式化) → 飞书群发
```

**5. 群聊机器人**
```
飞书 Webhook → 代码(提取消息) → Agent(回复) → 代码(格式化) → 飞书回复
```

### 在 n8n 中创建工作流

**通过 UI：** 打开 `http://localhost:5678` → 导入 JSON → 激活

**通过数据库：** 见 `references/workflow-examples.md` 中的 Python 代码，可直接插入工作流到 n8n 的 SQLite 数据库。

## 📁 项目结构

```
n8n-openclaw-workflow/
├── README.md              ← 英文文档
├── README.zh-CN.md        ← 中文文档（你在这里）
├── SKILL.md               ← OpenClaw Skill 定义
├── scripts/
│   └── agent-proxy.js     ← Agent HTTP 代理
└── references/
    ├── minimal-workflow.json    ← 导入到 n8n 的工作流
    └── workflow-examples.md     ← 5 种工作流模式 + 数据库代码
```

## 🛠️ 常见问题

| 问题 | 解决方法 |
|------|---------|
| n8n 启动失败 | 检查 Node.js 版本（需要 >= 18） |
| 代理返回错误 | 确认 `openclaw` CLI 在 PATH 中 |
| Webhook 404 | 确认工作流已在 n8n 中激活 |
| Agent 超时 | 在 HTTP 请求节点选项中增加超时时间（默认 300s） |

## 📄 许可证

MIT
