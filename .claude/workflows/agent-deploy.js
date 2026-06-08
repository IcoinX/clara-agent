/**
 * Clara — Agent Deploy Pipeline
 *
 * Orchestration: Claude (architecture) → Ollama (boilerplate) → Claude (review) → Git delivery
 *
 * Usage: workflow: deploy agent for [CLIENT_BRIEF]
 * Params: {
 *   clientBrief: string,        // What the client wants the agent to do
 *   tier: "starter" | "full" | "enterprise",
 *   channels: string[],         // ["telegram", "discord", "webhook"]
 *   supabaseProject: string,    // optional: existing Supabase project URL
 * }
 */

// Phase 1: Architecture design — Claude thinks, Ollama documents
const [architecture, soulConfig] = await Promise.all([
  spawnSubagent("design-agent-architecture", {
    prompt: `You are Clara, an expert AI agent architect. Design a complete OpenClaw agent for this client brief:

CLIENT BRIEF: ${params.clientBrief}
TIER: ${params.tier}
CHANNELS: ${params.channels.join(", ")}

Define:
1. Agent name, role, and core personality (SOUL.md content)
2. List of skills needed (max 3 for starter, unlimited for full/enterprise)
3. Data sources and APIs required
4. Supabase schema (tables + key columns)
5. Estimated compute requirements

Return structured JSON.`,
  }),

  spawnSubagent("draft-soul-md", {
    prompt: `Based on this client brief, write a SOUL.md file for an OpenClaw agent:

BRIEF: ${params.clientBrief}

SOUL.md defines the agent's identity: name, mission, personality, constraints, and communication style.
Write it as a markdown file. Be specific and opinionated — vague agents fail.`,
  }),
]);

// Phase 2: Parallel boilerplate generation via Ollama (fast, no cost)
const skills = architecture.skills || [];
const generatedSkills = await Promise.all(
  skills.map((skill) =>
    spawnSubagent(`generate-skill-${skill.name}`, {
      model: "ollama/qwen2.5-coder",
      prompt: `Generate the OpenClaw skill implementation for: ${skill.name}
               Description: ${skill.description}
               Input schema: ${JSON.stringify(skill.inputSchema)}
               Output schema: ${JSON.stringify(skill.outputSchema)}

               Write complete, runnable Node.js code. Export as default async function.
               Handle errors gracefully. Add minimal inline comments only where logic is non-obvious.`,
    })
  )
);

// Phase 3: Supabase schema generation via Ollama
const supabaseSchema = await spawnSubagent("generate-supabase-schema", {
  model: "ollama/qwen2.5-coder",
  prompt: `Generate the Supabase SQL schema for this agent:

ARCHITECTURE: ${JSON.stringify(architecture, null, 2)}

Write CREATE TABLE statements with RLS policies.
Include: agent_logs, agent_state, client_config tables as minimum.
Add indexes for common query patterns.`,
});

// Phase 4: Code review — Claude reviews everything Ollama generated
const [skillsReview, schemaReview] = await Promise.all([
  spawnSubagent("review-generated-skills", {
    prompt: `Review these auto-generated OpenClaw skill implementations for correctness and security:

${generatedSkills.map((s, i) => `--- Skill ${i + 1} ---\n${s}`).join("\n\n")}

Check for: error handling gaps, security issues, performance problems, API misuse.
Return: { approved: boolean, issues: [], fixes: {} }
If issues found, provide the corrected code in fixes.`,
  }),

  spawnSubagent("review-supabase-schema", {
    prompt: `Review this Supabase schema for the agent deployment:

${supabaseSchema}

Check for: missing indexes, weak RLS policies, data type choices, normalization issues.
Return corrected SQL if needed.`,
  }),
]);

// Phase 5: Adversarial test — try to break the agent design
const adversarialTest = await spawnSubagent("stress-test-agent-design", {
  prompt: `You are a hostile user trying to abuse this AI agent:

AGENT SOUL: ${soulConfig}
SKILLS: ${JSON.stringify(architecture.skills)}

List the top 5 attack vectors or edge cases that would cause the agent to:
- Leak sensitive data
- Enter an infinite loop
- Produce wrong outputs
- Be exploited for unintended purposes

Then for each, suggest a mitigation the developer should implement.`,
});

// Phase 6: Assemble final delivery package
const deliveryPackage = {
  "SOUL.md": soulConfig,
  "AGENTS.md": `# ${architecture.agentName} — Agent Configuration\n\n${JSON.stringify(architecture, null, 2)}`,
  "skills/": generatedSkills.map((code, i) => ({
    filename: `${skills[i]?.name || `skill-${i}`}.js`,
    content: skillsReview.fixes?.[i] || code,
  })),
  "database/schema.sql": schemaReview.correctedSQL || supabaseSchema,
  "SECURITY_REVIEW.md": adversarialTest,
  "README.md": `# ${architecture.agentName}\n\nDeployed by Clara — ${new Date().toISOString()}\n\nClient brief: ${params.clientBrief}`,
};

return {
  package: deliveryPackage,
  architecture,
  tier: params.tier,
  estimated_setup_time: params.tier === "starter" ? "48h" : "72h",
  delivery_method: "private-git-repo",
};
