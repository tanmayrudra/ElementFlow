# Multi-model AI agents: use cases and process

This guide describes how to split frontend, backend and QA automation work across several Claude models, each acting as a specialist agent, with a shared handoff format and a human approval gate. It covers the use cases, the process that runs them, and how to measure whether the setup works.

It builds on the existing single-model design in [AI_BUILDER.md](AI_BUILDER.md): the model never writes to the product directly. Every agent returns structured output that is validated before anything is applied.

## 1. Principles

1. **Right model for the job.** Use the most capable model for planning and judgement, and smaller, faster models for high-volume, well-specified work.
2. **Structured handoffs.** Agents exchange JSON that matches a schema, never free text. Free text is for humans.
3. **Validate before apply.** Nothing an agent produces reaches the repository, the database or the editor until a deterministic check passes (type-check, schema, tests, linter).
4. **Bounded loops.** Every repair loop has a maximum number of attempts (CompoForge's AI builder uses 3). After that, the task goes to a person.
5. **Least privilege.** Each agent gets only the tools its role needs. Only the Build agent can write files; only the QA agent can run the browser.
6. **Human gate before release.** A person approves the final diff and the test report.

## 2. Model roster

| Role | Model | Why this model | Typical cost profile |
| --- | --- | --- | --- |
| Orchestrator and planner | `claude-opus-5-5` | Breaks a request into tasks, resolves conflicts between agents, decides when to stop. | Low volume, high judgement |
| Frontend builder | `claude-sonnet-5-5` | Good at React, TypeScript and Tailwind; fast enough for iterative edits. | Medium volume |
| Backend builder | `claude-sonnet-5-5` | Handles route handlers, validation (Zod) and data access reliably. | Medium volume |
| Reviewer (security and correctness) | `claude-opus-5-5` | Catches subtle issues such as auth gaps, injection and race conditions. | Low volume, high value |
| QA test writer | `claude-sonnet-5-5` | Writes Vitest and browser tests from acceptance criteria. | Medium volume |
| Test triage and log summariser | `claude-haiku-5-5` | Classifies failures, groups duplicates, summarises logs cheaply. | High volume, low complexity |
| Doc and changelog writer | `claude-haiku-5-5` | Turns merged diffs into release notes and docs. | High volume, low complexity |

Model IDs can change. Keep the roster in one configuration file, and re-run the evaluation in section 8 before switching a role to a different model. Set the default model for the existing AI builder with `COMPOFORGE_AI_MODEL`.

## 3. Shared architecture

```
            ┌────────────────────────────────────────────┐
user ──────►│ Orchestrator (opus-5-5)                    │
request     │  • plan tasks, assign agents, set budgets  │
            └──────┬───────────────┬───────────────┬─────┘
                   │               │               │
        ┌──────────▼──┐   ┌────────▼────┐   ┌──────▼───────┐
        │ Frontend    │   │ Backend     │   │ QA test      │
        │ builder     │   │ builder     │   │ writer       │
        │ (sonnet)    │   │ (sonnet)    │   │ (sonnet)     │
        └──────┬──────┘   └──────┬──────┘   └──────┬───────┘
               └────────┬────────┘                 │
                 ┌──────▼───────────┐              │
                 │ Deterministic    │◄─────────────┘
                 │ checks           │   tsc, eslint, vitest,
                 │ (no model)       │   schema validation
                 └──────┬───────────┘
                        │ fail → repair loop (max 3)
                 ┌──────▼───────────┐
                 │ Reviewer         │
                 │ (opus-5-5)       │
                 └──────┬───────────┘
                        │
                 ┌──────▼───────────┐     ┌──────────────────┐
                 │ Human approval   │────►│ Merge / release  │
                 └──────────────────┘     └──────────────────┘

 Test triage (haiku-5-5) reads QA logs in parallel and writes a short report.
```

The deterministic checks are plain code, not a model. They are the cheapest and most reliable gate, so they run first.

## 4. Handoff contract

Every agent receives and returns the same envelope. The orchestrator rejects any message that does not match it.

```json
{
  "taskId": "FE-102",
  "role": "frontend-builder",
  "goal": "Add a Pricing section with three tiers to the landing page",
  "inputs": {
    "files": ["src/app/(marketing)/page.tsx"],
    "acceptance": [
      "Three tiers render on mobile and desktop",
      "Each tier has a CTA that links to /plan"
    ]
  },
  "constraints": {
    "maxFilesChanged": 4,
    "maxAttempts": 3,
    "tokenBudget": 60000
  },
  "output": {
    "status": "ready_for_checks | blocked",
    "changedFiles": [],
    "summary": "",
    "openQuestions": []
  }
}
```

Rules for the contract:

- `status: blocked` requires a non-empty `openQuestions` list. The orchestrator then asks a person, not another model.
- `changedFiles` must be a subset of `inputs.files` unless the orchestrator approves more.
- Agents never see each other's private reasoning, only the envelopes.

## 5. Process: from request to release

| Stage | Owner | Input | Output | Gate |
| --- | --- | --- | --- | --- |
| 1. Intake | Orchestrator | User request, repo context | Task list with acceptance criteria | Criteria are testable |
| 2. Plan | Orchestrator | Task list | Assigned tasks, file scope, budgets | Scope fits the budget |
| 3. Build | Frontend / backend builders | Task envelope | Changed files (uncommitted) | Schema-valid output |
| 4. Check | Deterministic tools | Changed files | Pass or fail with error text | `tsc`, `eslint`, unit tests pass |
| 5. Repair | Same builder | Check errors | Revised files | At most 3 attempts |
| 6. Test | QA test writer | Acceptance criteria, changed files | New or updated tests | Tests run and fail before the fix, pass after it |
| 7. Review | Reviewer (opus) | Diff, tests, check results | Findings with severity | No open high-severity findings |
| 8. Triage | Test triage (haiku) | Test logs | Grouped failures and suggested owner | Report produced |
| 9. Approve | Human | Diff, review, triage report | Approve, request changes, or reject | Human sign-off |
| 10. Release | Orchestrator (after approval) | Approved diff | Commit, PR, release note | Branch protection passes |

Stage 6 runs a test before the fix whenever possible. A test that passes before the change proves nothing, so the QA writer must show it failing first.

## 6. Use cases

Each use case lists the agents involved, the inputs, the expected output, and the success measure.

### 6.1 Frontend use cases

**F1. Build a new UI section from a design brief**
- Agents: orchestrator, frontend builder, reviewer.
- Input: a short brief and an existing page file.
- Output: a React component and its styles, using the project's design tokens.
- Success: renders on mobile and desktop; no new lint or type errors; reviewer finds no accessibility regressions (labels, focus order, contrast).

**F2. Convert a design or screenshot into a component**
- Agents: frontend builder (vision input), reviewer.
- Input: a screenshot and the component library.
- Output: a component that reuses existing primitives rather than new styles.
- Success: at least 90% of visual regions are matched in a side-by-side check; no new colours outside the token set.

**F3. Accessibility fixes across a page**
- Agents: orchestrator, frontend builder, Haiku triage for the audit report.
- Input: an accessibility audit report.
- Output: fixes grouped by file, one commit per group.
- Success: audit issue count drops; no visual change in the screenshot diff unless intended.

**F4. Responsive layout repair**
- Agents: frontend builder, QA writer (viewport tests).
- Input: a bug report with a breakpoint and a screenshot.
- Output: a CSS or layout fix plus a viewport test at that breakpoint.
- Success: the new test fails before the fix and passes after; other breakpoints unchanged.

**F5. Editor component property panels**
- Agents: frontend builder, backend builder (schema), reviewer.
- Input: a new node type from the component schema.
- Output: inspector fields that match the schema's props, with validation messages.
- Success: every prop in the schema has an editable field; invalid values show an error and are not saved.

### 6.2 Backend use cases

**B1. New API route with validation**
- Agents: orchestrator, backend builder, reviewer, QA writer.
- Input: the endpoint contract (method, path, request and response shape).
- Output: a route handler, a Zod schema, and tests for the valid and invalid cases.
- Success: invalid input returns 400 with no side effects; the route requires authentication where the contract says so.

**B2. Authentication and authorisation review**
- Agents: reviewer (opus) as the main agent, backend builder for fixes.
- Input: the auth modules and routes.
- Output: a list of findings ranked by severity, and fixes for the high ones.
- Success: every protected route is covered by a test that checks an unauthenticated and a wrong-user request.

**B3. Data migration or storage change**
- Agents: orchestrator, backend builder, reviewer.
- Input: the current and target storage schema.
- Output: migration code, a rollback path, and a data check script.
- Success: the migration runs on a copy of the data; the check script counts match before and after.

**B4. Third-party integration (payments, email, storage)**
- Agents: backend builder, reviewer.
- Input: the provider's API documentation and the required events.
- Output: a client module, a webhook handler, and signature verification.
- Success: a request with a bad signature is rejected; the handler is idempotent (a repeated event changes nothing).

**B5. Performance and cost review**
- Agents: reviewer (opus), Haiku for log summarising.
- Input: request logs and slow query output.
- Output: a ranked list of changes with estimated effect.
- Success: each suggested change comes with a benchmark before and after.

### 6.3 QA automation use cases

**Q1. Generate unit tests from acceptance criteria**
- Agents: QA writer, reviewer.
- Input: the acceptance criteria and the changed module.
- Output: Vitest tests in `tests/unit/`, following the existing test layout.
- Success: each acceptance criterion maps to at least one test; the tests fail when the feature is removed.

**Q2. Mutation check on existing tests**
- Agents: QA writer, Haiku for summarising results.
- Input: a module and its tests.
- Output: small deliberate code changes (mutants) and a report of which ones the tests catch.
- Success: at least 80% of mutants are caught. Survivors become new test cases.

**Q3. Browser end-to-end flows**
- Agents: QA writer, Haiku for the failure summary.
- Input: a user journey (for example: sign up, build a component, export).
- Output: a browser test script and a screenshot at each step.
- Success: the flow passes twice in a row (to rule out flakiness); screenshots attached to the report.

**Q4. Flaky test investigation**
- Agents: Haiku (triage), QA writer (fix), reviewer.
- Input: the last 30 runs of a test, with pass and fail status.
- Output: the likely cause (timing, shared state, test order) and a fix.
- Success: the test passes in 20 consecutive runs after the fix.

**Q5. Regression triage after a release**
- Agents: Haiku (grouping), reviewer (root-cause analysis).
- Input: failing test names, logs, and the commits since the last green run.
- Output: failures grouped by likely cause, each with a suspected commit.
- Success: the suspected commit is correct in at least 70% of cases, measured against the final fix.

**Q6. Accessibility and visual regression checks**
- Agents: QA writer, Haiku for report generation.
- Input: the list of key pages and the viewports to check.
- Output: an accessibility scan and a screenshot diff per page.
- Success: no new critical accessibility issues; visual differences are reviewed by a person.

### 6.4 Cross-cutting use cases

**X1. Full feature delivery** (frontend, backend and tests together)
- Agents: all, coordinated by the orchestrator.
- Sequence: schema and API first (backend builder), then UI (frontend builder), then tests (QA writer), then review.
- Success: the feature passes every stage in section 5 without a manual repair.

**X2. Documentation and release notes**
- Agents: Haiku (drafting), orchestrator (accuracy check against the diff).
- Output: a changelog entry and updated docs under `docs/`.
- Success: every claim in the notes maps to a commit in the release.

## 7. Guardrails

| Risk | Control |
| --- | --- |
| Agent edits files outside its scope | Path allowlist per task; the orchestrator rejects any other path. |
| Endless repair loops | Hard limit of 3 attempts; then escalate to a person. |
| Runaway cost | Token budget per task in the envelope; the orchestrator stops the task when exceeded. |
| Secrets in prompts or logs | Never pass `.env` files or keys to an agent; redact tokens in logs before triage. |
| Unsafe code in output | Reviewer step plus a static check for `eval`, raw HTML injection and unvalidated input. |
| Tests weakened to pass | The QA writer may not edit an existing assertion without a reason in the report; the reviewer checks for it. |
| Prompt injection from web pages or files | Treat fetched content as data; agents do not take instructions from it. |
| Unreviewed changes reaching main | Human approval is required; the orchestrator cannot merge. |

## 8. Measuring the system

Track these metrics for each use case in a simple table, updated after every batch of tasks.

| Metric | Definition | Target |
| --- | --- | --- |
| First-pass check rate | Share of tasks that pass the deterministic checks without repair | ≥ 70% |
| Mean repair attempts | Average attempts per task | ≤ 1.5 |
| Escalation rate | Share of tasks handed to a person | ≤ 15% |
| Human approval rate | Share of proposed changes approved without edits | ≥ 80% |
| Escaped defects | Bugs found after release that the process should have caught | Falling each month |
| Cost per accepted task | Total model spend divided by approved tasks | Tracked, reviewed monthly |

Keep an evaluation set of 20 to 30 past tasks with known good outcomes. Run it before changing a model in the roster, a prompt, or a budget. A change ships only if the metrics hold or improve.

## 9. Rollout plan

1. **Pilot one use case.** Start with B1 (new API route) or Q1 (unit tests), since both have clear pass and fail signals.
2. **Add the deterministic checks and the envelope.** Without them, the agents have no reliable gate.
3. **Add the reviewer.** Measure how often it finds real issues versus noise, and tune its instructions.
4. **Expand to frontend use cases** (F1, F4) once the pilot meets its targets for two weeks.
5. **Add cross-cutting flows** (X1) last, since they depend on every other piece.

### Implementation status

| Rollout step | Code | Status |
| --- | --- | --- |
| 2. Deterministic checks and envelope | `src/services/agents/envelope.ts`, `checks.ts`, `roster.ts` | Done. Schema, scope, path and read-only rules, and the ordered check runner, with tests in `tests/unit/agents.test.ts`. |
| Guardrail: 3-attempt repair loop and token budget | `src/services/agents/repair.ts` | Done. The builder is injected, so no model call is needed to test it. Tests in `tests/unit/agents-repair.test.ts`. |
| Guardrail: static unsafe-code scan | `src/services/agents/guardrails.ts` | Done for `eval`, `new Function`, raw HTML and string timers. Line-based, so it flags candidates for the reviewer rather than proving safety. |
| 1. Pilot (B1 or Q1) | Not started | Needs a model-backed builder and a reviewer, which do not exist yet. |
| 3 to 5. Reviewer, frontend and cross-cutting flows | Not started | Depend on the pilot. |
| Section 8 metrics and evaluation set | Not started | No task history exists yet to measure. |

Not yet covered by code: the "tests weakened to pass" guardrail, path allowlists beyond the envelope's scope check, and the human approval gate.

## 10. Relation to this repository

- The existing AI builder ([AI_BUILDER.md](AI_BUILDER.md)) already follows the pattern in sections 3 and 4 for component generation: a provider call, Zod validation, and a repair loop with at most 3 attempts.
- Code checks already in place: `tsc --noEmit`, `pnpm lint`, and Vitest (`npx vitest run`).
- Schema rules that agents must respect are in [COMPONENT_SCHEMA.md](COMPONENT_SCHEMA.md).
- Element access by plan (free or Pro) is enforced on the server, so a builder agent must not bypass it when it adds nodes.
