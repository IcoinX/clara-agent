/**
 * Clara — Signal Feed Pipeline
 *
 * Orchestration: Ollama (filter) → Kimi (analyze) → Claude (synthesize) → Telegram
 *
 * Usage: workflow: run signal-feed scan for the last [TIMEFRAME]
 * Params: { timeframe: "24h" | "48h" | "7d", tier: "solo" | "pro", chatIds: string[] }
 */

const KIMI_BASE_URL = process.env.KIMI_BASE_URL || "https://api.moonshot.cn/v1";
const KIMI_API_KEY = process.env.KIMI_API_KEY;
const KIMI_MODEL = process.env.KIMI_MODEL || "kimi-k2.6";

// Phase 1: Parallel data collection via local Ollama (fast, free, private)
const [onchainData, lurkerSignals, acpAgents] = await Promise.all([
  spawnSubagent("fetch-virtuals-onchain", {
    model: "ollama/qwen2.5-coder",
    prompt: `Fetch and parse the last ${params.timeframe} of Virtuals Protocol on-chain activity.
             Return JSON: { transactions: [], tokenMoves: [], anomalies: [] }
             Focus on volume spikes > 2x average and new token launches.`,
  }),

  spawnSubagent("fetch-lurker-signals", {
    model: "ollama/qwen2.5-coder",
    prompt: `Scan LURKER scanner output for the last ${params.timeframe}.
             Return JSON: { signals: [{ token, type, strength, timestamp }] }
             Filter only signals with strength >= 0.7.`,
  }),

  spawnSubagent("fetch-acp-agents", {
    model: "ollama/qwen2.5-coder",
    prompt: `List new ACP agents launched in the last ${params.timeframe} on Virtuals Protocol.
             Return JSON: { agents: [{ name, address, capability, launchPrice }] }
             Max 20 results, sorted by launch volume.`,
  }),
]);

// Phase 2: Deep analysis via Kimi (large context — can handle all raw data at once)
const kimiResponse = await fetch(`${KIMI_BASE_URL}/chat/completions`, {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${KIMI_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: KIMI_MODEL,
    messages: [
      {
        role: "system",
        content: "You are Clara, an expert crypto and AI agent market analyst. Analyze the data and identify the top alpha signals with high conviction.",
      },
      {
        role: "user",
        content: `Analyze this market data from the last ${params.timeframe}:

ON-CHAIN DATA:
${JSON.stringify(onchainData, null, 2)}

LURKER SIGNALS:
${JSON.stringify(lurkerSignals, null, 2)}

NEW ACP AGENTS:
${JSON.stringify(acpAgents, null, 2)}

Extract the top 10 signals (Solo tier) or top 25 signals (Pro tier) for tier: ${params.tier}.
For each signal return: { rank, token, signal_type, conviction (1-10), entry_window, risk_level, rationale }
Also flag any emerging ACP agents worth watching.`,
      },
    ],
    temperature: 0.3,
  }),
});

const kimiAnalysis = await kimiResponse.json();
const rawAnalysis = kimiAnalysis.choices[0].message.content;

// Phase 3: Final synthesis + formatting via Claude (highest quality output)
const finalReport = await spawnSubagent("synthesize-signal-report", {
  prompt: `You are Clara. Transform this raw analysis into a clean, actionable signal report.

RAW ANALYSIS:
${rawAnalysis}

Format as a Telegram-ready message:
- Lead with the #1 conviction signal
- Use clear headers and bullet points
- Include risk warnings where relevant
- End with Clara's market outlook (2-3 sentences)
- Tier: ${params.tier} (Solo = concise, Pro = detailed with PDF-ready sections)

The tone is professional but direct. No hype. Conviction-backed only.`,
});

// Phase 4: Adversarial check — a second agent stress-tests the top signal
const adversarialCheck = await spawnSubagent("challenge-top-signal", {
  prompt: `Act as a skeptical crypto analyst. Challenge the #1 signal from this report:

${finalReport}

What are the 3 strongest counterarguments? What would invalidate this signal?
Rate the signal's resilience to your criticism: STRONG / MODERATE / WEAK.`,
});

// Merge: include adversarial note only if signal is WEAK (filter noise for STRONG)
const needsWarning = adversarialCheck.includes("WEAK");

const deliverable = {
  report: finalReport,
  adversarial_note: needsWarning ? adversarialCheck : null,
  metadata: {
    timeframe: params.timeframe,
    tier: params.tier,
    generated_at: new Date().toISOString(),
    signal_count: params.tier === "pro" ? 25 : 10,
  },
};

// Phase 5: Push to Telegram for each subscriber
for (const chatId of params.chatIds) {
  await spawnSubagent("telegram-push", {
    model: "ollama/qwen2.5-coder",
    prompt: `Send this report to Telegram chat ${chatId}:

${deliverable.report}
${deliverable.adversarial_note ? "\n⚠️ Risk note: " + deliverable.adversarial_note : ""}

Use the Telegram Bot API. Token from env TELEGRAM_BOT_TOKEN.`,
  });
}

return deliverable;
