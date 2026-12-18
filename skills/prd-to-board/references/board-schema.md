# Board Data Schema & Dual-Mode Authoring Guide

`scripts/build-board.mjs` compiles one JSON file (`<slug>-board-data.json`) into both `<slug>-board.html` and `<slug>-tables.md` while enforcing every quality guardrail deterministically.

## Dual-Mode Writing Rules

1. **Zero opaque internal IDs**: Never put invented codes like `REQ-DEV-01`, `DEC-03`, `FW-01`, `HW-02`, `CIQ-01`, `BE-01`, `PM-01` in `title`, `pTitle`, `desc`, `pDesc`, `opens`, `pOpens`, `q`, `pQ`, `impact`, or `pImpact`. Use chapter-relative indices (`2.6-1`, `补A-1`) and original PRD anchors (`R1.3 §2.6`, `APP-08`, `D-09`).
2. **Pull framing**: In `opens` / `pOpens` and `topDecisions`, frame items as what decisions or inputs our owned side needs. Never pre-fill owner/department assignments in data fields; leave the board's live input boxes blank.
3. **Stock vs delta discipline**: For `kind: "MOD"`, describe *only the incremental delta* required on top of the existing base. Never double-count already-built stock features.
4. **Plain-language parity (every field mandatory)**:
   - Replace jargon with everyday user outcomes (e.g., `ACK` → “收到主机回话才算成功”, `OTA` → “无线更新系统”, `Drift 表` → “手机本地记录本”).
   - `pOpens` and `pQ`: Write as direct, polite spoken questions the user can read aloud word-for-word in a meeting.
   - `pHint`: One concrete, actionable line per task:
     - `READY` → `怎么验收：<1-sentence click-and-verify check>`
     - `BLOCKED` → `卡点：<exact external protocol/asset/parameter awaited>`
     - `DECIDE` → `待拍板 / 建议动作：<exact decision needed before committing>`
5. **Qualitative complexity only**: Allowed `diff` values: `S`, `M`, `L`, `XL`, or conditional ranges (`S~M`, `M~L`, `S或L`, `M或XL`, `S或M`, `M或L`, `L或XL`). Never include person-days or hours (`天`, `人天`, `周`, `h`, `d`).

## JSON Schema (`<slug>-board-data.json`)

```json
{
  "meta": {
    "title": "Project X App 需求对齐看板",
    "version": "v1",
    "subtitle": "紧跟 PRD 目录（2.1 ~ 2.9 + 补充 A/B）｜ 单一数据源，一键切换「人话 / 专业」",
    "storageKey": "project_x_alignment_notes_v1",
    "defaultMode": "plain",
    "baselineReminder": "交接小提醒：接手源码第一天确认编译脚本、签名与关键底座能力可用。",
    "ownedEndLabel": "App 端",
    "baseVersionLabel": "现有代码底座（1.0.5）"
  },
  "glossary": [
    { "term": "BLE / 蓝牙协议", "plain": "蓝牙“传纸条合同”", "usage": "手机和硬件约定发什么内容代表什么动作" }
  ],
  "chapters": [
    {
      "id": "2.1",
      "short": "2.1 主链路",
      "title": "一句话与主链路",
      "pTitle": "核心主流程（连设备 → 开骑 → 存记录）",
      "isSupp": false,
      "hasConflict": false,
      "prdRef": "PRD §2.1 + 交互稿 F01~03",
      "what": "Engineering summary of what this chapter requires.",
      "pWhat": "Plain-language user story of what this chapter achieves.",
      "base": "Engineering summary of what exists in the codebase vs gaps.",
      "pBase": "Plain-language summary of what the old version already has vs what is missing.",
      "opens": ["Engineering wording of open decision or external input needed."],
      "pOpens": ["Spoken-style plain-language meeting question."],
      "tasks": [
        {
          "id": "2.1-1",
          "kind": "NEW | MOD | REUSE",
          "tier": "READY | BLOCKED | DECIDE",
          "order": 1,
          "diff": "S | M | L | XL | S~M | M~L | S或L | M或XL",
          "highlight": false,
          "title": "Engineering task title",
          "desc": "Engineering delta description",
          "pTitle": "Plain-language task title",
          "pDesc": "Plain-language user outcome description",
          "pHint": "怎么验收：... / 卡点：... / 待拍板：...",
          "ref": "PRD §2.1 / APP-02"
        }
      ]
    }
  ],
  "topDecisions": [
    {
      "n": 1,
      "lvl": "🔴 致命",
      "cls": "b-red",
      "chap": "2.9 / 2.3",
      "ref": "PRD §A.3.1 vs 交互稿 D-09",
      "q": "Engineering phrasing of the decision",
      "impact": "Engineering impact summary",
      "pQ": "【问相关方】开会直接照着念的大白话提问",
      "pImpact": "大白话解释为什么必须先拍板以及对工作量的影响"
    }
  ],
  "oos": {
    "neverTitle": "🚫 绝对不做红线（严禁建空入口）",
    "neverPTitle": "🚫 绝对不做的红线（谁顺嘴加需求直接拿这条挡回去）",
    "laterTitle": "⏸️ 明确非首版必达（建议移入 V2）",
    "laterPTitle": "⏸️ 明确先不放进首版（留给下一版）",
    "never": [
      { "tech": "Engineering redline (HTML strong/code allowed)", "plain": "Plain-language redline", "ref": "PRD §1.1" }
    ],
    "later": [
      { "tech": "Deferred item", "plain": "Plain-language deferred item", "ref": "PRD §2.2" }
    ]
  }
}
```

## Automated Checks Run by `build-board.mjs`

1. Schema completeness: `meta`, `glossary` (≥ 1 item), `chapters` (≥ 1), `topDecisions`, `oos`.
2. Every chapter has `what`/`pWhat`, `base`/`pBase`, `opens`/`pOpens`, and non-empty `tasks`.
3. Every task has unique `id`, unique integer `order`, valid `kind`/`tier`/`diff`, non-empty `ref`, and complete `title`/`desc`/`pTitle`/`pDesc`/`pHint`.
4. Zero leaked opaque internal IDs (`/\b(REQ|DEC|FW|HW|CIQ|BE|PM)-[A-Z0-9-]+\b/`) in meeting-facing text.
5. Zero fake time estimates (`人天`, `工时`, `\d+天`, `\d+周`) inside `diff`.
6. Compiled `<slug>-board.html` embedded `<script>` passes `node --check` cleanly.
