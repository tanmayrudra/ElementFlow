/*
 * Model roster for the multi-agent workflow (docs/MULTI_MODEL_AGENTS.md,
 * section 2). One file holds every role so a model change is a single edit,
 * followed by the evaluation described in section 8.
 */

export const AGENT_ROLES = [
  "orchestrator",
  "frontend-builder",
  "backend-builder",
  "reviewer",
  "qa-writer",
  "triage",
  "docs-writer",
] as const;

export type AgentRole = (typeof AGENT_ROLES)[number];

export interface AgentRoleConfig {
  model: string;
  /** Read-only roles may review or summarise but never change files. */
  canWriteFiles: boolean;
}

export const AGENT_ROSTER: Record<AgentRole, AgentRoleConfig> = {
  orchestrator: { model: "claude-opus-5-5", canWriteFiles: false },
  "frontend-builder": { model: "claude-sonnet-5-5", canWriteFiles: true },
  "backend-builder": { model: "claude-sonnet-5-5", canWriteFiles: true },
  reviewer: { model: "claude-opus-5-5", canWriteFiles: false },
  "qa-writer": { model: "claude-sonnet-5-5", canWriteFiles: true },
  triage: { model: "claude-haiku-5-5", canWriteFiles: false },
  "docs-writer": { model: "claude-haiku-5-5", canWriteFiles: true },
};
