# Background Subagent Research Prompts

Use fresh-context background **`self`** subagents in Step 2 of `prd-to-board`. Keep temporary extraction scripts and cleaned text dumps in the conversation's scratch directory (`<appDataDir>\brain\<conversation-id>\scratch\`), leaving the repository untouched except for the final report files in `research/`.

### File Extraction Discipline (Applies to All Modes)
- **Large `.html` with embedded images/CSS**: Strip `<style>`, `<script>`, and `data:image/...` payloads via a scratch script while preserving every heading, section number, paragraph, list, table, callout, and image caption/alt text. Read 100% of the cleaned text.
- **Binary `.docx`**: Extract `word/document.xml` (paragraphs and tables in order) into scratch and read 100% of it.
- **`.pdf`**: Read all pages completely.

---

## Subagent 1: PRD Analyst Researcher

**Role**: `PRD Analyst Researcher`  
**TypeName**: `self`  
**Output**: `<work-dir>/research/<slug>-prd-analysis.md`

### Default Mode (Single Clear PRD)
1. **Document Overview & Section Map**: Version metadata and complete 1:1 section table of contents.
2. **Owned-End Requirement Inventory**: Grouped by original PRD sections (plus natural Supplement groups for unmentioned engineering infrastructure like auth, permissions, OTA, or legacy tools). Every row cites the exact PRD anchor, readiness status (`[已定]` / `[待确认]` / `[沿用参考]` / `[工程建议]`), external inputs needed (neutral pull framing), and concrete pitfalls.
3. **Ambiguities & Unresolved Questions**: Internal contradictions, missing thresholds, or unstated error/recovery paths that must be settled before coding.
4. **External Inputs Needed (Separated From Owned-End Work)**: Grouped neutrally by domain topic (e.g., Hardware/Firmware Protocol, Backend API, External SDK, Product/UI), stating which owned-end items each unresolved input blocks.
5. **Out-of-Scope Redlines**: Two sublists — **Absolute Never-Build Redlines** and **Deferred / Non-MVP Items**.

### Optional Branch A (Activate ONLY When ≥2 PRDs or Conflicting Versions Exist)
Add these two sections and apply them across the inventory:
- **Version Evolution & Authority Diff**: Major additions, removals, and rule changes between primary and supplemental PRDs with exact section citations from each.
- **Explicit Conflict Table**: Every cross-document and intra-document contradiction (`Conflict # | Topic | Primary PRD verbatim + anchor | Supplemental PRD verbatim + anchor | Impact on owned end`). Tag conflicted tasks `[冲突待裁决]`. Audit any numbered historical open-question list (e.g., `D-01..D-20`) for closure status.

### Completion Criterion
Every section of every input PRD is read end-to-end, every claim cites an exact PRD anchor, and zero thresholds, protocols, or work-hour estimates are fabricated.

---

## Subagent 2: Codebase Delta Researcher

**Role**: `Codebase Delta Researcher`  
**TypeName**: `self`  
**Output**: `<work-dir>/research/<slug>-codebase-gap.md`

### Default Mode (Trusted Current Codebase)
1. **Architecture Snapshot**: Tech stack, state management, local storage/DB schema, native shells/bridges, external SDKs, backend API coverage (audit OpenAPI/Swagger if present to flag missing endpoints), and build readiness.
2. **Domain Delta Matrix**: Aligned 1:1 with the PRD's capability domains. For each domain, cite exact existing files/modules, state concrete gaps/defects, and classify as `REUSE` (verify only), `MOD` (describe incremental delta only), or `NEW` (greenfield).
3. **Routine Handoff Reminder**: 2–3 concise sanity items (build scripts, keys/signing, critical DB/SDK hooks).

### Optional Branch B (Activate ONLY When Checked-Out Repo Differs From Target Docs / Is Obfuscated)
Enforce strict **Dual-Baseline Isolation**:
- *Baseline A (Documented Target)* — explicitly marked `⚠️ 文档声称，待最新源码复核` with exact doc section citations.
- *Baseline B (Verified Local Repo)* — exact file paths and line numbers inspected in the checked-out workspace.
- Replace the 2-line reminder with a concrete **Day-1 Anti-Mine Verification Checklist** (6–8 pass/fail checks stating which domains auto-upgrade in complexity if a check fails).

### Completion Criterion
Every capability claim cites an exact source file path, API spec path, or architecture doc section; documented claims and verified source code are never conflated.
