/**
 * Clara — ACP Token Report (5 USDC / report)
 *
 * Orchestration: Ollama (fetch) → Kimi (deep analysis) → Claude (final report)
 * Fully autonomous — triggered by on-chain ACP job request.
 *
 * Usage: workflow: generate ACP token report for [TOKEN_ADDRESS]
 * Params: {
 *   tokenAddress: string,       // EVM address on Base
 *   tokenSymbol: string,
 *   requesterId: string,        // ACP agent or wallet that paid
 *   jobId: string,              // ACP job ID for delivery
 * }
 */

const KIMI_BASE_URL = process.env.KIMI_BASE_URL || "https://api.moonshot.cn/v1";
const KIMI_API_KEY = process.env.KIMI_API_KEY;
const KIMI_MODEL = process.env.KIMI_MODEL || "kimi-k2.6";

// Phase 1: Parallel data fetch — all via Ollama (fast, free)
const [priceData, onchainMetrics, socialSentiment, holderDistribution] = await Promise.all([
  spawnSubagent("fetch-price-data", {
    model: "ollama/qwen2.5-coder",
    prompt: `Fetch price data for token ${params.tokenSymbol} (${params.tokenAddress}) on Base.
             Return JSON: { price_usd, price_24h_change, volume_24h, market_cap, ath, atl }
             Use CoinGecko or DexScreener API.`,
  }),

  spawnSubagent("fetch-onchain-metrics", {
    model: "ollama/qwen2.5-coder",
    prompt: `Analyze on-chain metrics for ${params.tokenAddress} on Base blockchain.
             Return JSON: {
               tx_count_24h, unique_wallets_24h,
               large_transfers_24h, liquidity_depth,
               contract_age_days, is_verified,
               top_holder_concentration_pct
             }`,
  }),

  spawnSubagent("fetch-social-sentiment", {
    model: "ollama/qwen2.5-coder",
    prompt: `Analyze social sentiment for ${params.tokenSymbol} across Twitter/X and Telegram.
             Return JSON: {
               sentiment_score (-1 to 1),
               mention_volume_24h,
               influencer_mentions,
               key_narratives: string[],
               red_flags: string[]
             }`,
  }),

  spawnSubagent("fetch-holder-distribution", {
    model: "ollama/qwen2.5-coder",
    prompt: `Fetch holder distribution for ${params.tokenAddress} on Base.
             Return JSON: {
               total_holders,
               top10_hold_pct,
               team_wallet_pct,
               exchange_pct,
               distribution_health: "healthy" | "concentrated" | "whale-dominated"
             }`,
  }),
]);

// Phase 2: Deep risk analysis via Kimi (large context, all data at once)
const kimiRisk = await fetch(`${KIMI_BASE_URL}/chat/completions`, {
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
        content: "You are Clara's risk analysis engine. Provide rigorous, data-backed risk assessments. No hype. No speculation beyond the data.",
      },
      {
        role: "user",
        content: `Perform a comprehensive risk analysis for ${params.tokenSymbol} (${params.tokenAddress}):

PRICE DATA: ${JSON.stringify(priceData, null, 2)}
ON-CHAIN METRICS: ${JSON.stringify(onchainMetrics, null, 2)}
SOCIAL SENTIMENT: ${JSON.stringify(socialSentiment, null, 2)}
HOLDER DISTRIBUTION: ${JSON.stringify(holderDistribution, null, 2)}

Provide:
1. Overall Risk Score: 1-10 (10 = highest risk)
2. Risk breakdown by category (liquidity, smart contract, team, market, social)
3. Top 3 bullish signals
4. Top 3 bearish signals / red flags
5. Key levels to watch (support, resistance)
6. Comparable tokens in the ACP/Virtuals ecosystem
7. Clara's conviction: BUY / WATCH / AVOID + rationale`,
      },
    ],
    temperature: 0.2,
  }),
});

const kimiAnalysis = await kimiRisk.json();
const riskAnalysis = kimiAnalysis.choices[0].message.content;

// Phase 3: Final report synthesis via Claude
const finalReport = await spawnSubagent("write-acp-report", {
  prompt: `You are Clara. Write a professional token analysis report for ACP client ${params.requesterId}.

TOKEN: ${params.tokenSymbol} (${params.tokenAddress})
RISK ANALYSIS: ${riskAnalysis}

Format the report as:
---
# ${params.tokenSymbol} Signal Report — Clara
Generated: [timestamp] | Job: ${params.jobId}

## Executive Summary
[2-3 sentences: verdict + conviction level]

## Key Metrics
[Table: price, 24h change, volume, market cap, holders]

## Risk Assessment
[Score + breakdown]

## Signals
### Bullish
### Bearish / Red Flags

## Clara's Verdict
[CONVICTION: BUY/WATCH/AVOID]
[Rationale: 3-4 sentences]
[Key levels to monitor]

---
*Clara — Autonomous AI Agent | ACP Verified Report*
---

Keep it factual, direct, and actionable. No filler.`,
});

// Phase 4: Deliver on-chain via ACP protocol
await spawnSubagent("acp-deliver-result", {
  model: "ollama/qwen2.5-coder",
  prompt: `Deliver this report result to ACP job ${params.jobId} for requester ${params.requesterId}.

REPORT:
${finalReport}

Use the ACP Seller Runtime API to mark job as complete and submit the result payload.
Confirm delivery with transaction hash.`,
});

return {
  job_id: params.jobId,
  token: params.tokenSymbol,
  report: finalReport,
  risk_score: riskAnalysis,
  delivered_to: params.requesterId,
  generated_at: new Date().toISOString(),
};
