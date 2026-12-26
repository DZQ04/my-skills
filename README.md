# My Agent Skills

Personal white-box engineering skills that plug cleanly into the [mattpocock/skills](https://github.com/mattpocock/skills) workflow (`/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` → `/code-review` → `/retro`).

## Install Globally

```bash
npx skills add DZQ04/my-skills -g -y
```

## Included Skills

| Skill | When to Use | What It Produces |
|---|---|---|
| **`/prd-to-board`** | Release-level / multi-module PRD | Dual-mode (Plain Language / Engineering) interactive alignment board, Markdown tables, and a white-box dev guide |
| **`/req-brief`** | Before a meeting or build on **one** requirement | 5-step plain-language runtime script, ownership & landing verdict, two practical options, 30-second spoken script, recipient-grouped questions, and next-step route (read-only) |
| **`/dev-debrief`** | Right after `/implement` or any code change | 5-sentence plain-language walkthrough from real `git diff`, checkable hands-on/device acceptance checklist, and a 3-minute internalization card (read-only) |

## Recommended White-Box Flow

```text
Release PRD        → /prd-to-board
Single requirement → /req-brief (→ /to-questionnaire if blocked on others)
Lock & slice       → /grill-with-docs → /to-spec → /to-tickets
Build & review     → /implement (TDD + two-axis /code-review)
Verify & retain    → /dev-debrief (→ /retro if a guardrail was missing)
```
