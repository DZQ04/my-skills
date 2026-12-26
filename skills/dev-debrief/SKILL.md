---
name: dev-debrief
description: Explain completed code changes in plain language, produce a checkable manual/device acceptance list, and distill one reusable takeaway.
disable-model-invocation: true
argument-hint: "[optional git ref, commit, or feature name]"
---

# Post-Implementation White-Box Debrief & Internalization

Close the white-box loop **after** `/implement` (or any coding change): verify what actually changed from git primary sources, explain it in plain language so the user can defend it to teammates, supply a checkable hands-on verification list, and lock in one reusable takeaway.

**Scope guardrail**: Treat this as a read-only verification and learning debrief. Keep repository code untouched unless the user explicitly asks to append a takeaway to their learning notes.

## Steps

### Step 1: Inspect the Actual Diff

Read the real change set from git before explaining anything:
1. Run `git status` and inspect the diff against the user's specified fixed point (or working tree / `HEAD~1..HEAD` if already committed), plus any untracked files.
2. Note which automated checks or tests actually ran and passed in this session, and explicitly flag any area covered only by mocks or not yet run.

**Done when**: Every modified or added file in the change set and its verification status is accounted for from git output.

### Step 2: 5-Sentence Plain-Language Walkthrough

Explain the change in **at most 5 crisp bullets**:
- Group by user/business purpose rather than dumping raw diffs.
- For each group, state **which module/files changed**, **why** in plain language, and **what neighboring behavior was left untouched**.
- Define any technical term that may be unfamiliar in one everyday phrase on first mention (remind the user they can invoke `/wait-what` on any unclear point).
- Call out every remaining unverified seam honestly (for example: requires physical hardware test, pending backend contract, or needs upgrade-install migration check).

**Done when**: The user can accurately explain what changed, why, and what still needs live verification to a PM or teammate in 30 seconds.

### Step 3: Checkable Hands-On Acceptance Checklist

Produce **3–6 objective verification items** using this exact format:

```markdown
- [ ] **操作**：<concrete user action> → **预期**：<observable pass/fail outcome>
```

Cover all three categories:
1. **Core path + persistence**: primary action followed by app/page restart or reload.
2. **Failure / boundary path**: unauthenticated/guest state, invalid input, network loss, timeout, or disconnect recovery (whichever applies).
3. **Regression / compatibility**: existing user data, prior version upgrade, or sibling device/mode unaffected.

Tag any step that cannot be proven by unit tests alone with `[需真机/联调]`. Keep every expectation observable and binary (replace vague phrases like "works normally" with exact UI or state outcomes).

**Done when**: Every acceptance item has an explicit action, an observable binary expectation, and coverage across core, boundary, and regression cases.

### Step 4: 3-Minute Internalization Card

Help the user turn this completed task into durable judgment without bogging them down:
1. **Updated 5-step script (conditional)**: Include a compact 5-step runtime script *only* if this change created a new core flow or materially changed an existing one; otherwise skip it.
2. **One portable rule**: Distill **1 single-sentence engineering rule** learned from this task that transfers to future requirements (for example: ownership split, migration rule, async/disconnect guardrail, or platform constraint).
3. **One 20-second recall check**: Ask **1 short plain-language question** testing the key boundary or failure mode of this change, and wait for the user's answer (or fold the reference answer in a brief spoiler block if they asked for a static note).
4. **Optional next step**:
   - If the build hit a preventable AI mistake or missing guardrail → recommend `/retro` to harden repo standards or automated checks.
   - Offer to append the takeaway to the user's handbook or learning notes only if they want it persisted.

**Done when**: Walkthrough, checkable acceptance checklist, and internalization card are delivered concisely with zero unrequested file edits.
