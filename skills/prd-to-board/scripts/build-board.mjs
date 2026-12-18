#!/usr/bin/env node
/**
 * Deterministic validator & dual-format compiler for the prd-to-board skill.
 * Input:  --data <board-data.json> --out-dir <dir> --slug <slug> [--storage-key <key>]
 * Output: <out-dir>/<slug>-board.html  (dual-mode offline interactive board)
 *         <out-dir>/<slug>-tables.md   (clean Markdown tables for Feishu/Notion/Word)
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATE_PATH = path.resolve(__dirname, '..', 'resources', 'board-template.html');

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--') && i + 1 < argv.length) {
      args[k.slice(2)] = argv[++i];
    }
  }
  return args;
}

const OPAQUE_ID_RE = /\b(?:REQ|DEC|FW|HW|CIQ|BE|PM)-[A-Z0-9-]+\b/g;
const FAKE_ESTIMATE_RE = /(?:人天|工时|\d+\s*(?:天|周|小时|h\b|d\b))/i;
const VALID_KINDS = new Set(['NEW', 'MOD', 'REUSE']);
const VALID_TIERS = new Set(['READY', 'BLOCKED', 'DECIDE']);
const VALID_DIFFS = new Set(['S', 'M', 'L', 'XL', 'S~M', 'M~L', 'L~XL', 'S或M', 'S或L', 'M或L', 'M或XL', 'L或XL']);

function checkNoOpaqueIds(text, fieldPath, errors) {
  if (typeof text !== 'string') return;
  const hits = text.match(OPAQUE_ID_RE);
  if (hits) {
    errors.push(`Opaque internal ID leaked in ${fieldPath}: ${hits.join(', ')}`);
  }
}

function validateData(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return ['Root JSON must be an object'];

  if (!data.meta || typeof data.meta !== 'object') errors.push('Missing meta object');
  else {
    if (!data.meta.title) errors.push('meta.title is required');
    if (!data.meta.storageKey) errors.push('meta.storageKey is required');
  }

  if (!Array.isArray(data.glossary) || data.glossary.length === 0) {
    errors.push('glossary must be a non-empty array of plain-language terms');
  } else {
    data.glossary.forEach((g, i) => {
      if (!g.term || !g.plain || !g.usage) errors.push(`glossary[${i}] requires term, plain, usage`);
    });
  }

  if (!Array.isArray(data.chapters) || data.chapters.length === 0) {
    errors.push('chapters must be a non-empty array');
  }

  const seenTaskIds = new Set();
  const seenOrders = new Set();
  let totalTasks = 0;

  (data.chapters || []).forEach((c, ci) => {
    const cp = `chapters[${ci}](${c.id || '?'})`;
    for (const k of ['id', 'short', 'title', 'pTitle', 'prdRef', 'what', 'pWhat', 'base', 'pBase']) {
      if (!c[k] || typeof c[k] !== 'string') errors.push(`${cp}.${k} is required string`);
    }
    if (!Array.isArray(c.opens) || !Array.isArray(c.pOpens)) {
      errors.push(`${cp}.opens and pOpens must be arrays`);
    } else {
      c.opens.forEach((o, j) => checkNoOpaqueIds(o, `${cp}.opens[${j}]`, errors));
      c.pOpens.forEach((o, j) => checkNoOpaqueIds(o, `${cp}.pOpens[${j}]`, errors));
    }
    if (!Array.isArray(c.tasks) || c.tasks.length === 0) {
      errors.push(`${cp}.tasks must be a non-empty array`);
      return;
    }

    c.tasks.forEach((t, ti) => {
      totalTasks++;
      const tp = `${cp}.tasks[${ti}](${t.id || '?'})`;
      for (const k of ['id', 'kind', 'tier', 'diff', 'title', 'desc', 'pTitle', 'pDesc', 'pHint', 'ref']) {
        if (!t[k] || typeof t[k] !== 'string') errors.push(`${tp}.${k} is required non-empty string`);
      }
      if (typeof t.order !== 'number' || !Number.isInteger(t.order) || t.order < 1) {
        errors.push(`${tp}.order must be positive integer`);
      } else if (seenOrders.has(t.order)) {
        errors.push(`Duplicate task order ${t.order} at ${tp}`);
      } else {
        seenOrders.add(t.order);
      }
      if (t.id) {
        if (seenTaskIds.has(t.id)) errors.push(`Duplicate task id "${t.id}"`);
        seenTaskIds.add(t.id);
      }
      if (t.kind && !VALID_KINDS.has(t.kind)) errors.push(`${tp}.kind invalid: ${t.kind}`);
      if (t.tier && !VALID_TIERS.has(t.tier)) errors.push(`${tp}.tier invalid: ${t.tier}`);
      if (t.diff) {
        if (FAKE_ESTIMATE_RE.test(t.diff)) errors.push(`${tp}.diff contains time/person-day estimate: ${t.diff}`);
        if (!VALID_DIFFS.has(t.diff)) errors.push(`${tp}.diff invalid qualitative tier: ${t.diff}`);
      }
      checkNoOpaqueIds(t.title, `${tp}.title`, errors);
      checkNoOpaqueIds(t.desc, `${tp}.desc`, errors);
      checkNoOpaqueIds(t.pTitle, `${tp}.pTitle`, errors);
      checkNoOpaqueIds(t.pDesc, `${tp}.pDesc`, errors);
      checkNoOpaqueIds(t.pHint, `${tp}.pHint`, errors);
    });
  });

  if (!Array.isArray(data.topDecisions)) {
    errors.push('topDecisions must be an array');
  } else {
    data.topDecisions.forEach((d, i) => {
      const dp = `topDecisions[${i}]`;
      for (const k of ['lvl', 'cls', 'chap', 'ref', 'q', 'impact', 'pQ', 'pImpact']) {
        if (!d[k] || typeof d[k] !== 'string') errors.push(`${dp}.${k} is required string`);
      }
      if (typeof d.n !== 'number') errors.push(`${dp}.n must be number`);
      checkNoOpaqueIds(d.q, `${dp}.q`, errors);
      checkNoOpaqueIds(d.impact, `${dp}.impact`, errors);
      checkNoOpaqueIds(d.pQ, `${dp}.pQ`, errors);
      checkNoOpaqueIds(d.pImpact, `${dp}.pImpact`, errors);
    });
  }

  if (!data.oos || !Array.isArray(data.oos.never) || !Array.isArray(data.oos.later)) {
    errors.push('oos.never and oos.later must be arrays');
  } else {
    [...data.oos.never, ...data.oos.later].forEach((x, i) => {
      if (!x.tech || !x.plain) errors.push(`oos item[${i}] requires both tech and plain`);
    });
  }

  return { errors, totalTasks };
}

function stripTags(s) {
  return String(s ?? '').replace(/<[^>]+>/g, '');
}
function mdCell(s) {
  return String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}
function tierLabel(t) {
  return t === 'READY' ? '✅ 立刻能做' : (t === 'BLOCKED' ? '⏸️ 等资料联调' : '❓ 先开会拍板');
}
function kindLabel(k) {
  return k === 'NEW' ? '🆕 全新' : (k === 'MOD' ? '🔧 改造' : '✅ 复用核验');
}

function generateMarkdown(data) {
  const m = data.meta;
  const owned = m.ownedEndLabel || '本端';
  const baseLbl = m.baseVersionLabel || '现有代码底座';
  const allTasks = [];
  data.chapters.forEach(c => c.tasks.forEach(t => allTasks.push({ ...t, chapShort: c.short })));
  allTasks.sort((a, b) => a.order - b.order);

  const readyCnt = allTasks.filter(t => t.tier === 'READY').length;
  const blockCnt = allTasks.filter(t => t.tier === 'BLOCKED').length;
  const decCnt = allTasks.filter(t => t.tier === 'DECIDE').length;

  const lines = [];
  lines.push(`# ${m.title}${m.version ? `（${m.version}）` : ''}`);
  lines.push('');
  lines.push(`> ${m.subtitle || ''}`);
  if (m.baselineReminder) lines.push(`> ${m.baselineReminder}`);
  lines.push(`> **总览**：${data.chapters.length} 个 PRD 章节大类 ｜ ${owned}任务共 **${allTasks.length}** 项（✅ 可先做 ${readyCnt} · ⏸️ 待外部输入 ${blockCnt} · ❓ 待拍板 ${decCnt}）｜ 必拍板问题 **${data.topDecisions.length}** 项`);
  lines.push('');

  if (data.glossary.length > 0) {
    lines.push('## 0. 高频词大白话速查');
    lines.push('');
    lines.push('| 术语 | 大白话含义 | 项目里干嘛用 |');
    lines.push('| --- | --- | --- |');
    data.glossary.forEach(g => lines.push(`| **${mdCell(g.term)}** | ${mdCell(g.plain)} | ${mdCell(g.usage)} |`));
    lines.push('');
  }

  lines.push('## 一、视角 1：按 PRD 章节逐章对齐（人话 + 专业对照）');
  lines.push('');
  data.chapters.forEach(c => {
    lines.push(`### ${c.id} ${c.pTitle}（原文：${c.title}）`);
    lines.push('');
    lines.push(`- **PRD 出处**：\`${c.prdRef}\``);
    lines.push(`- **① 产品故事（人话）**：${c.pWhat}`);
    lines.push(`- **② ${baseLbl}**：${c.pBase}`);
    lines.push('');
    lines.push(`| 序号 | 性质 | 就绪状态 | 难度 | ${owned}任务（人话版） | 验收 / 卡点提示 | 原版 PRD 出处 | 认领人 & 估时 |`);
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    c.tasks.forEach(t => {
      lines.push(`| \`${t.id}\` | ${kindLabel(t.kind)} | ${tierLabel(t.tier)} | ${t.diff} | **${mdCell(t.pTitle)}**<br>${mdCell(t.pDesc)} | ${mdCell(t.pHint)} | \`${mdCell(t.ref)}\` | |`);
    });
    lines.push('');
    if (c.pOpens.length > 0) {
      lines.push('**本章开会需拍板 / 外部输入（直接照着问）**：');
      c.pOpens.forEach(o => lines.push(`- ${o}`));
      lines.push('');
    }
  });

  lines.push('## 二、视角 2：按开工顺序 & 从简到难（排期总表）');
  lines.push('');
  lines.push(`| # | 就绪分层 | 所属章节 | 序号 | 性质 | 难度 | ${owned}具体要做的事（人话） | 工程技术口径 | 原版 PRD 出处 | 认领人 & 估时 |`);
  lines.push('| ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  allTasks.forEach((t, i) => {
    lines.push(`| ${i + 1} | ${tierLabel(t.tier)} | ${mdCell(t.chapShort)} | \`${t.id}\` | ${kindLabel(t.kind)} | ${t.diff} | **${mdCell(t.pTitle)}**<br>${mdCell(t.pDesc)} | **${mdCell(t.title)}**：${mdCell(t.desc)} | \`${mdCell(t.ref)}\` | |`);
  });
  lines.push('');

  lines.push(`## 三、视角 3：会上必拍板 ${data.topDecisions.length} 项 & 绝对不做红线`);
  lines.push('');
  lines.push('| # | 级别 | 关联章节 | 开会直接照着念的提问 | 大白话背景与影响 | 原版 PRD 出处 | 现场结论 | 认领人 |');
  lines.push('| ---: | --- | --- | --- | --- | --- | --- | --- |');
  data.topDecisions.forEach(d => {
    lines.push(`| #${d.n} | ${mdCell(d.lvl)} | \`${mdCell(d.chap)}\` | **${mdCell(d.pQ)}** | ${mdCell(d.pImpact)} | \`${mdCell(d.ref)}\` | | |`);
  });
  lines.push('');

  lines.push(`### ${data.oos.neverPTitle || '🚫 绝对不做红线'}`);
  data.oos.never.forEach(x => lines.push(`- ${stripTags(x.plain)}${x.ref ? `（\`${x.ref}\`）` : ''}`));
  lines.push('');
  lines.push(`### ${data.oos.laterPTitle || '⏸️ 明确先不放进首版'}`);
  data.oos.later.forEach(x => lines.push(`- ${stripTags(x.plain)}${x.ref ? `（\`${x.ref}\`）` : ''}`));
  lines.push('');

  const readyTasks = allTasks.filter(t => t.tier === 'READY');
  const blockedTasks = allTasks.filter(t => t.tier === 'BLOCKED');
  lines.push('## 四、白盒开发推进指南（怎么一步步指挥 AI 做并确认没改错）');
  lines.push('');
  lines.push('### 1. 标准节奏：每次只挑 1 个功能走完闭环（不贪多）');
  lines.push('1. **先对人话，不动代码**：输入 `/grill-with-docs` 对齐这 1 个功能的正常流程、异常提示与不做边界（遇到看不懂的黑话随时发 `/wait-what`）。');
  lines.push('2. **定规格拆切片**：在同一会话接着跑 `/to-spec` → `/to-tickets`，拆成可单独验收的小任务。');
  lines.push('3. **开新会话逐张实现**：每张票开全新上下文跑 `/implement`（自动带测试与代码审查），最后按下方「验收提示」亲自点一遍确认。');
  lines.push('');
  if (readyTasks.length > 0) {
    const first = readyTasks[0];
    lines.push('### 2. 第一批可直接开工队列（建议从第 1 条启动）');
    readyTasks.slice(0, 5).forEach((t, idx) => {
      lines.push(`${idx + 1}. \`${t.id}\` **${t.pTitle}**（难度 ${t.diff}）— ${t.pHint}`);
    });
    lines.push('');
    lines.push('> **可直接复制的启动口令示例**：');
    lines.push(`> \`/grill-with-docs 我们先做「${first.id} ${first.pTitle}」（出处：${first.ref}）。请先用大白话跟我对齐正常流程、异常情况和验收清单，确认无误后再出规格。\``);
    lines.push('');
  }
  if (blockedTasks.length > 0) {
    lines.push('### 3. 含外部/硬件依赖功能的联调 4 步法（对应第二层任务）');
    lines.push('1. **先签接口/协议合同再并行**：先按协议用假模拟器（Mock）把界面与状态流写完，不干等联调环境。');
    lines.push('2. **先验通道通不通**：拿到真实接口/硬件样机后，先用独立调试工具验证连通与字段一致，再接进主程序。');
    lines.push('3. **先跑主流程，再专测异常**：重点测断连重连、切后台、超时重试、重复发包与中断恢复。');
    lines.push('4. **带证据跨端报障**：每次提问题只发 4 样——操作步骤、原始请求/发送日志、实际返回（或超时）、现象截图/视频与版本号。');
    lines.push('');
  }

  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.data || !args['out-dir'] || !args.slug) {
    console.error('Usage: node build-board.mjs --data <board-data.json> --out-dir <dir> --slug <slug> [--storage-key <key>]');
    process.exit(1);
  }

  const raw = fs.readFileSync(args.data, 'utf8').replace(/^\uFEFF/, '');
  const data = JSON.parse(raw);
  if (args['storage-key']) {
    data.meta = data.meta || {};
    data.meta.storageKey = args['storage-key'];
  }

  const { errors, totalTasks } = validateData(data);
  if (errors.length > 0) {
    console.error('Validation FAILED:');
    errors.forEach(e => console.error('  - ' + e));
    process.exit(1);
  }

  const templatePath = args.template ? path.resolve(args.template) : TEMPLATE_PATH;
  const template = fs.readFileSync(templatePath, 'utf8');
  const safeJson = JSON.stringify(data).replace(/<\/script/gi, '<\\/script');
  const pageTitle = `${data.meta.title}${data.meta.version ? `（${data.meta.version} · 小白人话 / 工程专业 双模切换版）` : ''}`;
  const html = template
    .replace('__PAGE_TITLE__', pageTitle.replace(/</g, '&lt;'))
    .replace('__BOARD_DATA__', safeJson);

  // Syntax check embedded script with node --check
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  if (!m) {
    console.error('Internal error: template missing <script> block');
    process.exit(1);
  }
  const tmpJs = path.join(os.tmpdir(), `prd_board_check_${Date.now()}.js`);
  try {
    fs.writeFileSync(tmpJs, m[1], 'utf8');
    execFileSync(process.execPath, ['--check', tmpJs], { stdio: 'pipe' });
  } finally {
    if (fs.existsSync(tmpJs)) fs.unlinkSync(tmpJs);
  }

  fs.mkdirSync(args['out-dir'], { recursive: true });
  const htmlPath = path.join(args['out-dir'], `${args.slug}-board.html`);
  const mdPath = path.join(args['out-dir'], `${args.slug}-tables.md`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  fs.writeFileSync(mdPath, generateMarkdown(data), 'utf8');

  console.log(JSON.stringify({
    status: 'OK',
    chapters: data.chapters.length,
    tasks: totalTasks,
    topDecisions: data.topDecisions.length,
    glossaryTerms: data.glossary.length,
    htmlPath,
    mdPath
  }, null, 2));
}

main();
