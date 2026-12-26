---
name: req-brief
description: Turn a single requirement into a plain-language 5-step runtime brief, ownership verdict, two options, 30-second meeting script, and next-step handoff.
disable-model-invocation: true
argument-hint: "<requirement text, board item ID, or optional handbook path>"
---

# Requirement Brief & Pre-Meeting Copilot

Prepare a clear, white-box analysis for **one requirement** (a product message, ticket, or single item picked from a release board) so the user understands how the system works today, knows who must act, can communicate clearly in meetings, and can hand off cleanly to downstream build skills.

**Scope guardrail**: Keep all repository source files untouched during this skill. Deliver only the brief and route to the next skill.

## Steps

### Step 1: Ground in Primary Sources

Inspect primary sources before reasoning:
1. Check the active workspace for `AGENTS.md`, `GLOSSARY.md`, architecture/API/schema/protocol docs, and the relevant code paths.
2. If the user provides an external handbook or doc path (or `AGENTS.md` points to one), read the relevant sections there as well.
3. Separate **verified facts** (with exact file or doc section citations) from **unknowns**. Tag every unconfirmed detail `待核实`; leave unverified APIs, columns, or hardware commands explicitly marked rather than assumed.

**Done when**: Every technical claim in the upcoming sections is backed by a cited primary source or explicitly marked `待核实`.

### Step 2: Split Compound Asks & Narrate the 5-Step Runtime Script

1. **Split compound asks**: If the request bundles multiple distinct capabilities (for example: local storage + cloud sync + admin view), split them into labeled sub-asks (`A`, `B`, `C`) so each gets its own verdict.
2. **Narrate today's 5-step runtime script**: For each affected existing flow, trace how it runs *today* in **5 plain-language steps** from trigger to persistence/output: who initiates → what payload/command is sent → what interface/table/protocol handles it → what side effect occurs (triggers, queues, caches, hardware writes) → what comes back.
   - Translate unfamiliar technical jargon into a one-phrase everyday analogy on first mention.
   - For a completely greenfield feature, trace the closest neighboring flow and mark where the new path diverges.

**Done when**: Someone without deep code familiarity can read the 5-step script in under 60 seconds and see exactly which step breaks or lacks support under the new ask.

### Step 3: Map Ownership & Classify Landing Points

Overlay each sub-ask onto the 5-step script and assign its landing class(es):
1. **Owned layer only** — required APIs, fields, and device protocols already exist.
2. **One-time hook + config/admin** — behavior exists; changeable content or switches live in config/admin so future updates require no release.
3. **Upstream/backend code (no schema change)** — missing parameter or response field, while the backing column already exists.
4. **Upstream/backend + schema migration** — new column, table, or constraint (add a new migration; leave historical migrations untouched).
5. **Hardware / firmware / external protocol or OS/store policy** — missing device command, physical/bandwidth limit, or platform review rule (e.g., iOS/Android permissions).
6. **Upload / infra / build & release config** — object storage direct upload, env vars, flavors, signing, or deployment rules.

State the exact boundary between **what the owned side controls** and **what external teams control** (for example: client send-queue/timeout vs firmware packet handling/ACK; client UI vs backend validation).

**Done when**: Every sub-ask has a landing class, cited evidence, and an explicit owned-vs-external split.

### Step 4: Propose Two Practical Options & Boundary Questions

1. **Two options** (whenever external dependency, risk, or scope is non-trivial):
   - **Option A (Complete / Target)**: full solution with all cross-team dependencies listed plainly.
   - **Option B (Minimal / Phased Fallback)**: smallest safe slice or protective fallback (Phase 1 local-only, graceful degradation, or hiding an unsafe entry) that protects timeline and safety.
2. **Boundary audit**: Check only the boundaries relevant to this ask — unauthenticated/guest state, duplicate taps/concurrency, localization, permission/risk controls, hidden/soft-deleted records, cross-page pagination, offline/timeout/error states, backward compatibility (old data or old firmware), and platform/hardware limits.
3. **Targeted questions**: List **3–5 concrete questions** grouped by who holds the answer (`问产品`, `问后端`, `问硬件/固件`, `问设计`).

**Done when**: Both options state concrete trade-offs and every open question names its recipient.

### Step 5: Deliver the 30-Second Spoken Script & Next-Step Route

1. **30-second spoken script**: Write a natural spoken response the user can use directly in a meeting following: `结论 → 现状原因（引用 5 步卡点）→ 两套方案与依赖 → 风险或建议`. Omit raw file paths and column names from the spoken script.
2. **Buy-time line**: Include a 1-sentence fallback line for live follow-ups the user should verify back at their desk rather than guess on the spot.
3. **Next-step handoff** (point to the single right existing skill):
   - Unresolved questions owned by colleagues or PMs → `/to-questionnaire`
   - Ready to lock decisions, edge cases, and domain terms in this repo → `/grill-with-docs` → `/to-spec` → `/to-tickets`
   - Small, fully clear slice ready to build → `/implement` (followed by `/dev-debrief`)
   - Input is actually a multi-module release PRD → `/prd-to-board`

**Done when**: All five sections (5-step script, landing verdict, two options, 30-second spoken script + recipient-grouped questions, next-step route) are delivered in plain language with zero project files modified.
