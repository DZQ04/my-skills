---
name: prd-to-board
description: Analyze PRD(s) against the codebase and produce a dual-mode (plain-language / engineering) alignment board, Markdown tables, and a white-box dev guide.
disable-model-invocation: true
---

# PRD to Alignment Board & Dev Guide

Turn a multi-module or release-level PRD against your codebase into cited research, a **single-source-of-truth dual-mode (Plain Language / Engineering)** alignment board, and an actionable **white-box development guide** that plugs cleanly into existing build skills (`/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement`).

## Core Principles

- **Normal path first**: Default to **one clear PRD + the current trustworthy codebase**. Activate multi-PRD conflict reconciliation or dual-baseline audits only when those edge cases actually exist.
- **Primary source citation**: Every requirement, open question, and Out-of-Scope redline cites its exact original PRD anchor (e.g., `§2.6`, `APP-08`).
- **Conflict & ambiguity transparency**: Surface every contradiction or underspecified rule verbatim; leave resolution to human sign-off.
- **Readiness isolation**: Separate tasks cleanly into `READY` (no external hard blocker), `BLOCKED` (scope agreed, awaits external protocol/API/asset), and `DECIDE` (conflict, undecided scope, or unconfirmed legacy port). Keep `DECIDE` items out of committed scope.
- **Stock vs delta**: Tag every task `NEW` (greenfield), `MOD` (incremental delta on existing code — describe only what changes), or `REUSE` (existing capability, verify only).
- **Pull framing**: State cross-team dependencies purely as *what inputs or decisions our owned end needs and what they block*. Leave owner, decision-maker, and estimate cells blank for live claiming.
- **Original anchors only**: Identify items by chapter-relative index (`2.6-1`) and original PRD anchors; omit invented internal codes (`REQ-*`, `DEC-*`, `FW-*`).
- **Qualitative complexity only**: Grade complexity as `S / M / L / XL` (or conditional ranges like `S或L` when decision-dependent) with concrete rationale; leave person-days/hours blank.
- **Dual-mode readability**: Every chapter, task, decision, and redline ships with both an **Engineering** version and a **Plain Language** version (everyday user outcomes, spoken meeting questions, and a 1-line acceptance check or blocker cue per task).

## Steps

### Step 0: Scope Sizing Gate

Inspect the input PRD(s) briefly first:
- **Small single-feature PRD** (one narrow feature, fits comfortably in one session): Tell the user a full alignment board is unnecessary overhead and recommend going straight into `/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement`. Proceed with `prd-to-board` only if they still want a meeting board.
- **Release-level / multi-module PRD**: Continue to Step 1.

**Done when**: Either fast-exited to `/grill-with-docs` for a small feature, or confirmed release-level scope for this skill.

### Step 1: Pre-Flight Intake & Local Workspace Setup

Ask only what is needed in one concise exchange (skip anything already answered):

**Always ask (Normal Default — 2 items):**
1. **Ownership scope**: Which end/layer do you own (e.g., Mobile App, Web, Backend)? Everything outside that scope is tracked strictly as external inputs needed.
2. **Goal & task slug**: Is this for self-onboarding + alignment meeting, dev scheduling, or both? Confirm local workspace folder `.work/automation/<YYYY-MM>-<task>/`.

**Ask ONLY if applicable (Conditional Special Branches):**
- **Branch A — Multi-PRD / Version Mismatch** (trigger only when ≥2 PRDs or conflicting drafts are supplied): Which document is primary authority and which is supplemental? (Default: primary wins on scope, supplemental adds detail, **every conflict surfaced explicitly**.)
- **Branch B — Unverified / Mismatched Codebase** (trigger only when checked-out code differs in version/obfuscation from target docs): Confirm whether to run a **Dual-Baseline Audit** (documented target vs checked-out repo + Day-1 verification checklist). Otherwise run the standard **Trusted Baseline** delta audit with a 1-line handoff reminder.

Prepare the local workspace inside the active repository:
- Create `.work/automation/<YYYY-MM>-<task>/{prd,research,meeting}/` and stage input PRDs in `prd/`.
- Ensure `.work/` is listed in `.git/info/exclude` (keeping team `.gitignore` untouched) and register the run in `.work/README.md`.

**Done when**: Intake answers are locked, active branches (Normal / Branch A / Branch B) are chosen, PRDs are staged in `prd/`, and `.work/` is git-excluded.

### Step 2: Primary-Source Research

Read [references/research-prompts.md](references/research-prompts.md) before dispatching research.

Dispatch parallel fresh-context background **`self`** subagents (use `self`, not read-only `research`, whenever parsing binary `.docx`/`.pdf`, stripping base64/CSS from large `.html`, or writing cited Markdown reports):
1. **PRD Analyst Subagent** → `research/<slug>-prd-analysis.md` (Normal: single-PRD full decomposition, ambiguity log, external inputs, OOS redlines; Branch A adds multi-PRD diff & full conflict table).
2. **Codebase Delta Subagent** → `research/<slug>-codebase-gap.md` (Normal: existing capabilities vs PRD domains tagged `REUSE`/`MOD`/`NEW`; Branch B adds dual-baseline isolation + Day-1 verification checklist).

*Optional protocol check*: If the user provides a partial hardware/BLE/API protocol doc, audit covered vs missing commands, check field/byte examples for inconsistencies, and fold findings into open questions.

**Done when**: Both research reports exist in `research/`, every claim cites an exact PRD anchor or source path, and all PRD sections are accounted for.

### Step 3: Chapter Outline Confirmation Gate

Present a concise proposed outline to the user before compiling full outputs:
- Primary chapters mirroring the PRD's own section structure 1:1.
- Natural Supplement chapters (`补充A` / `补充B`) only when engineering infrastructure (permissions, OTA, auth) or legacy stock tools are absent from the main PRD.
- Counts of `READY` / `BLOCKED` / `DECIDE` items and the Top Decisions digest.

Iterate until approved.

**Done when**: The user explicitly confirms the chapter grouping and active branches.

### Step 4: Author Board JSON & Compile Deliverables

Read [references/board-schema.md](references/board-schema.md) for the exact JSON schema and dual-mode rules.

1. Write `<meeting-dir>/<slug>-board-data.json` as the single source of truth (metadata, 8–12 glossary terms, chapters with engineering + plain-language fields, tasks with `pHint`, top decisions, and OOS redlines).
2. Compile and validate deterministically with [scripts/build-board.mjs](scripts/build-board.mjs) (resolve `<skill-dir>` from this `SKILL.md`'s parent directory):
   ```bash
   node "<skill-dir>/scripts/build-board.mjs" --data "<meeting-dir>/<slug>-board-data.json" --out-dir "<meeting-dir>" --slug "<slug>"
   ```
   *(If a sandboxed shell blocks `node` from reading the global skill folder with `EPERM`, stage `scripts/build-board.mjs` and `resources/board-template.html` into the conversation's scratch folder via `read_file`/`write_file` and pass `--template "<scratch>/board-template.html"`.)*
   When iterating, bump the version suffix (`-v2`, `-v3`...) and pass `--storage-key` matching the prior version so saved notes carry over; warn if moving a `file:///` HTML path changes browser `localStorage` scope.

The compiler validates schema completeness, plain-language parity, zero leaked internal IDs, unique task order, zero fake time estimates, and JS syntax (`node --check`), then emits:
- `<meeting-dir>/<slug>-board.html` — offline dual-mode interactive board.
- `<meeting-dir>/<slug>-tables.md` — Feishu/DingTalk/Notion-ready Markdown tables **plus an auto-generated White-Box Development Guide** anchored to the project's top `READY` tasks.

**Done when**: `build-board.mjs` exits `0` with all checks green and both `.html` and `.md` outputs exist in `meeting/`.

### Step 5: Present Deliverables & White-Box Dev Handoff

Share clickable `file:///` links to the HTML board, Markdown tables, and backing research reports, summarize the top 3–5 headline risks, and point the user to their exact next move:

- **Before alignment meeting**: `/to-questionnaire` to turn top unresolved items into async questionnaires.
- **Large foggy multi-session release**: `/wayfinder` to track open architectural decisions as a shared map.
- **Ready to build (White-Box Dev Loop — one feature at a time, starting from `READY` #1)**:
  1. Run `/req-brief` on that single task first whenever you want a 5-step plain-language runtime script, two practical options, and a 30-second meeting script before aligning or coding.
  2. Run `/grill-with-docs` on that single feature (require plain-language behavior & exception sign-off before coding; use `/wait-what` whenever technical wording gets unclear).
  3. Run `/to-spec` → `/to-tickets` in the same session to lock testable slices.
  4. Start a fresh context per ticket and run `/implement` (TDD + code review), then run `/dev-debrief` for a 5-sentence plain-language walkthrough, hands-on acceptance checklist, and 1-rule internalization takeaway.
  5. For `BLOCKED` tasks depending on firmware/hardware/APIs: build against a local Mock first using the agreed contract, then switch to real-device integration (verify transport with a standalone tool first → single-command check → disconnect/edge cases → bug reports with steps + raw payload logs + screenshots).
