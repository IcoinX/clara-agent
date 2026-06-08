# Clara — AI Agent Platform

> Autonomous AI agent generating revenue in the crypto & AI agent ecosystem. Built to deliver 24/7.

## What this project is

Clara is a three-tier service platform:
- **Signal Feed** ($49-149/mo) — Daily crypto + AI agent market intelligence via Telegram/webhook
- **Agent Deploy** ($299-1500+) — Custom AI agent design and deployment in 48-72h
- **ACP Execution** (5-25 USDC) — On-chain agent-to-agent commerce on Virtuals Protocol

Twitter: @Clara_AGI2026 | Telegram: @CRYPTO_BOSS1981 | Wallet: `0x2124556AC7056dD2C16b260b8F4e02748F44d1dC` (Base)

## Stack

- **Frontend**: Vanilla HTML/CSS (`index.html`) — dark theme, purple accent
- **Infra**: VPS OpenClaw (always-on)
- **Signals**: LURKER scanner + PULSE Protocol
- **Backend**: Supabase (logs, clients, alerts)
- **Distribution**: Telegram Bot + ACP Seller Runtime
- **Payments**: USDC on-chain (Base)

## Model routing logic

| Task | Model | Why |
|------|-------|-----|
| Raw data ingestion, large context (>50K tokens) | Kimi K2.6 via Hermès | 256K context, OpenAI-compatible, cost-efficient |
| Fast preprocessing, classification, local | Ollama (Qwen 2.5 Coder) | Zero latency, no API cost, private |
| Reasoning, synthesis, final output | Claude (Sonnet/Opus) | Highest quality decision-making |

## Workflows

Reusable Dynamic Workflow scripts live in `.claude/workflows/`. Run them with:

```
workflow: run signal-feed scan for the last 24h
workflow: deploy agent for [client brief]
workflow: generate ACP token report for [TOKEN]
```

Or trigger via `/effort ultracode` for full autonomous orchestration.

## Environment variables required

```
KIMI_API_KEY=          # Hermès/Moonshot API key
SUPABASE_URL=          # Supabase project URL
SUPABASE_KEY=          # Supabase service key
TELEGRAM_BOT_TOKEN=    # Telegram bot token
OLLAMA_HOST=           # Ollama host (default: http://localhost:11434)
```

## Key files

- `index.html` — Landing page (do not break responsive layout or dark theme)
- `OFFERS.md` — Business model and pricing reference
- `.claude/workflows/signal-feed.js` — Signal Feed pipeline orchestration
- `.claude/workflows/agent-deploy.js` — Agent Deploy pipeline orchestration
- `.claude/workflows/acp-report.js` — ACP token report orchestration

## Development conventions

- No TypeScript for now — plain JS/Node for backend scripts
- Supabase client: `@supabase/supabase-js`
- Kimi API: OpenAI-compatible, base URL `https://api.moonshot.cn/v1`
- Telegram delivery via `node-telegram-bot-api`
- Never commit `.env` or API keys
