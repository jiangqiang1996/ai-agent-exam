#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const skillsDir = join(root, "skills");
const errors = [];
const warnings = [];

const REQUIRED_SECTIONS = ["角色", "核心原则", "何时使用", "何时不使用", "执行流程", "输出格式", "安全边界", "完成标准"];
const ALLOWED_GROUPS = new Set(["学习辅导", "导出"]);
const RETIRED_SKILLS = ["exam-tutor", "exam-explain", "exam-question-bank", "exam-review", "exam-profile"];

function walk(dir, predicate, results = []) {
  if (!existsSync(dir)) return results;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, predicate, results);
    else if (predicate(full)) results.push(full);
  }
  return results;
}

function parseFrontmatter(text) {
  if (!text.startsWith("---\n")) return null;
  const end = text.indexOf("\n---", 4);
  if (end === -1) return null;
  const block = text.slice(4, end);
  const data = {};
  let current = null;
  for (const rawLine of block.split("\n")) {
    const line = rawLine.replace(/\r$/, "");
    if (!line.trim()) continue;
    const indent = line.match(/^\s*/)[0].length;
    const match = line.match(/^\s*([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) continue;
    const [, key, value] = match;
    if (indent > 0 && current) {
      if (!data[current] || typeof data[current] !== "object") data[current] = {};
      data[current][key] = value;
    } else {
      current = key;
      data[key] = value === "" ? {} : value;
    }
  }
  return data;
}

function checkSkill(skillName) {
  const skillDir = join(skillsDir, skillName);
  const skillFile = join(skillDir, "SKILL.md");
  if (!existsSync(skillFile)) {
    errors.push(`${skillName}: 缺少 SKILL.md`);
    return;
  }

  const text = readFileSync(skillFile, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const fm = parseFrontmatter(text);
  if (!fm) {
    errors.push(`${skillName}: frontmatter 缺失或不完整`);
    return;
  }

  if (fm.name !== skillName) {
    errors.push(`${skillName}: frontmatter name "${fm.name}" 与目录名不一致`);
  }
  if (!/^exam-[a-z0-9]+(-[a-z0-9]+)*$/.test(skillName)) {
    errors.push(`${skillName}: 技能名必须符合 exam-<slug> 格式`);
  }
  if (!fm.description || String(fm.description).trim().length < 10) {
    errors.push(`${skillName}: description 缺失或过短`);
  } else if (String(fm.description).length > 800) {
    errors.push(`${skillName}: description 超过 800 字符，应压缩为一句功能描述 + 触发词`);
  }
  if (!fm.compatibility || String(fm.compatibility).trim().length < 10) {
    errors.push(`${skillName}: compatibility 缺失或过短`);
  }
  if (!fm.metadata || typeof fm.metadata !== "object") {
    errors.push(`${skillName}: metadata 缺失`);
  } else {
    for (const key of ["author", "version", "exam-group"]) {
      if (!fm.metadata[key]) errors.push(`${skillName}: metadata.${key} 缺失`);
    }
    if (fm.metadata.version && !/^\d+\.\d+\.\d+$/.test(String(fm.metadata.version))) {
      errors.push(`${skillName}: metadata.version 必须是 x.y.z`);
    }
    if (fm.metadata["exam-group"] && !ALLOWED_GROUPS.has(String(fm.metadata["exam-group"]))) {
      errors.push(`${skillName}: metadata.exam-group 只能是 ${[...ALLOWED_GROUPS].join(" 或 ")}`);
    }
  }

  for (const section of REQUIRED_SECTIONS) {
    const pattern = new RegExp(`^## ${section}\\s*$`, "m");
    if (!pattern.test(text)) {
      errors.push(`${skillName}: 缺少必备章节 "## ${section}"`);
    }
  }
  if (/\b(?:TODO|FIXME|TBD)\b/.test(text)) {
    errors.push(`${skillName}: SKILL.md 含 TODO/FIXME/TBD 占位`);
  }
  for (const retired of RETIRED_SKILLS) {
    if (text.includes(retired)) {
      errors.push(`${skillName}: 出现已合并/删除的旧技能名 ${retired}`);
    }
  }

  const frontmatterEnd = text.indexOf("\n---", 4);
  for (const rawLine of text.slice(4, frontmatterEnd).split("\n")) {
    const match = rawLine.match(/^\s*([A-Za-z0-9_-]+):\s+(.*)$/);
    if (!match) continue;
    const [, key, value] = match;
    if (!/^["']/.test(value) && /:\s/.test(value)) {
      errors.push(`${skillName}: frontmatter ${key} 含未加引号的 ": "，YAML 会解析失败`);
    }
  }

  const forbidden = [
    /\.opencode\b/i,
    /\bopencode\b/i,
    /\bclaude code\b/i,
    /\bcursor\b/i,
    /\bcodex\b/i,
    /\bwindsurf\b/i,
    /\bcline\b/i,
    /\bgemini cli\b/i,
    /\bgithub copilot\b/i,
    /\$ARGUMENTS\b/,
    /\bsubagent_type\b/i,
    /\bAskUserQuestion\b/,
    /\bgwy-[a-z0-9-]+/i,
    /`user-profile`\s*工具/,
    /`export-document`\s*工具/,
    /`convert-md-to-html`\s*工具/,
    /`inline-html-resources`\s*工具/,
  ];
  for (const pattern of forbidden) {
    if (pattern.test(text)) {
      errors.push(`${skillName}: 出现宿主专属或旧工具表述 ${pattern}`);
    }
  }

  const refPattern = /(?:references|scripts)\/[A-Za-z0-9_./-]+/g;
  for (const match of text.matchAll(refPattern)) {
    const rel = match[0].replace(/[.,;:]+$/, "");
    const target = join(skillDir, rel);
    if (!existsSync(target)) {
      errors.push(`${skillName}: 引用了不存在的路径 ${rel}`);
    }
  }

  const bodyLines = text.split("\n").length;
  if (bodyLines > 500) {
    errors.push(`${skillName}: SKILL.md 有 ${bodyLines} 行，超过 500 行上限，应拆分到 references/`);
  }
}

function checkCrossSkillReferences(skillName, skillDir, allSkillNames) {
  const files = walk(skillDir, (file) => {
    if (file.includes(`${join("scripts", "vendor", "")}`)) return false;
    return /\.(md|mjs|js)$/.test(file);
  });

  const others = allSkillNames.filter((name) => name !== skillName);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const other of others) {
      if (text.includes(other)) {
        errors.push(`${skillName}: ${relative(root, file)} 引用了其它技能 ${other}`);
      }
    }
  }
}

function checkRetiredReferences(skillName, skillDir) {
  const files = walk(skillDir, (file) => {
    if (file.includes(`${join("scripts", "vendor", "")}`)) return false;
    return /\.(md|mjs|js)$/.test(file);
  });
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const retired of RETIRED_SKILLS) {
      if (text.includes(retired)) {
        errors.push(`${skillName}: ${relative(root, file)} 仍引用已合并/删除的旧技能名 ${retired}`);
      }
    }
  }
}

function checkPluginManifest(skillNames) {
  const manifestPath = join(root, ".claude-plugin", "plugin.json");
  if (!existsSync(manifestPath)) return;
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (error) {
    errors.push(`.claude-plugin/plugin.json: JSON 解析失败：${error.message}`);
    return;
  }
  const listed = new Set(
    (Array.isArray(manifest.skills) ? manifest.skills : [])
      .map((item) => String(item).replace(/^\.\/skills\//, "").replace(/\/$/, "")),
  );
  for (const name of skillNames) {
    if (!listed.has(name)) errors.push(`.claude-plugin/plugin.json: 未列出技能 ${name}`);
  }
  for (const name of listed) {
    if (!skillNames.includes(name)) errors.push(`.claude-plugin/plugin.json: 列出了不存在的技能 ${name}`);
  }
  const raw = JSON.stringify(manifest);
  for (const retired of RETIRED_SKILLS) {
    if (raw.includes(retired)) errors.push(`.claude-plugin/plugin.json: 仍引用旧技能名 ${retired}`);
  }
  try {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    if (manifest.version && pkg.version && manifest.version !== pkg.version) {
      errors.push(`.claude-plugin/plugin.json: version ${manifest.version} 与 package.json ${pkg.version} 不一致`);
    }
  } catch {
    // package.json 缺失或损坏时由 npm 自身报错
  }
}


function checkDocs(skillNames) {
  const readmePath = join(root, "README.md");
  if (!existsSync(readmePath)) {
    warnings.push("README.md 不存在，跳过文档同步检查");
    return;
  }
  const readme = readFileSync(readmePath, "utf8");
  for (const name of skillNames) {
    if (!readme.includes(name)) {
      errors.push(`README.md 未列出技能 ${name}`);
    }
  }
  for (const retired of RETIRED_SKILLS) {
    if (readme.includes(retired)) {
      errors.push(`README.md 仍引用已合并/删除的旧技能名 ${retired}`);
    }
  }
}


function checkSkillIsolation(skillName, skillDir) {
  const files = walk(skillDir, (file) => {
    if (file.includes(`${join("scripts", "vendor", "")}`)) return false;
    return /\.(md|mjs|js)$/.test(file);
  });
  const outsidePatterns = [
    { pattern: /\btools\//, label: "tools/ 目录" },
    { pattern: /\bnode_modules\b/, label: "node_modules" },
    { pattern: /(?:^|[^\w])package\.json\b/, label: "根目录 package.json" },
    { pattern: /[A-Za-z]:[\\/]/, label: "绝对 Windows 路径" },
    { pattern: /(?:^|\s)\/(?:Users|home|root|opt|var)\//, label: "绝对 Unix 路径" },
  ];

  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const { pattern, label } of outsidePatterns) {
      if (pattern.test(text)) {
        errors.push(`${skillName}: ${relative(root, file)} 引用了技能目录之外的 ${label}`);
      }
    }

    const withinSkill = (target) => target === skillDir || target.startsWith(`${skillDir}${sep}`);

    for (const match of text.matchAll(/(?:\.\.\/)+[A-Za-z0-9_./-]+/g)) {
      const resolved = resolve(dirname(file), match[0]);
      if (!withinSkill(resolved)) {
        errors.push(`${skillName}: ${relative(root, file)} 的相对引用越出技能目录：${match[0]}`);
      }
    }

    for (const match of text.matchAll(/^import\s+(?:[^"']+?\s+from\s+)?["']([^"']+)["']/gm)) {
      const specifier = match[1];
      if (specifier.startsWith("node:")) continue;
      if (specifier.startsWith("./") || specifier.startsWith("../")) {
        const resolved = resolve(dirname(file), specifier);
        if (!withinSkill(resolved)) {
          errors.push(`${skillName}: ${relative(root, file)} 的相对 import 越出技能目录：${specifier}`);
        }
      } else {
        errors.push(`${skillName}: ${relative(root, file)} 引用了外部包 ${specifier}，技能必须自包含`);
      }
    }
  }
}

function checkScripts() {
  const scripts = walk(skillsDir, (file) => file.endsWith(".mjs") && !file.includes(`${join("vendor", "")}`));
  const toolScripts = walk(join(root, "tools"), (file) => file.endsWith(".mjs"));
  for (const file of [...scripts, ...toolScripts]) {
    const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    if (result.status !== 0) {
      errors.push(`${relative(root, file)}: node --check 失败\n${result.stderr}`);
    }
  }
}

function checkRuntime() {
  const runtime = join(skillsDir, "exam-export", "scripts", "vendor", "runtime");
  if (!existsSync(runtime)) {
    errors.push("exam-export: 缺少 vendor/runtime，请运行 npm run build:vendor");
    return;
  }
  const required = ["katex.min.css", "mermaid.min.js", "chart.umd.min.js", "d3.min.js", "markmap-view.js", "markmap-toolbar.js", "markmap-toolbar.css"];
  for (const file of required) {
    if (!existsSync(join(runtime, file))) {
      errors.push(`exam-export: vendor/runtime 缺少 ${file}`);
    }
  }
}

function main() {
  if (!existsSync(skillsDir)) {
    console.error("缺少 skills/ 目录");
    process.exit(1);
  }

  const skillNames = readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();

  if (skillNames.length === 0) {
    errors.push("skills/ 下没有任何技能");
  }

  for (const name of skillNames) {
    checkSkill(name);
    checkSkillIsolation(name, join(skillsDir, name));
    checkCrossSkillReferences(name, join(skillsDir, name), skillNames);
    checkRetiredReferences(name, join(skillsDir, name));
  }
  checkDocs(skillNames);
  checkPluginManifest(skillNames);
  checkScripts();
  checkRuntime();

  for (const warning of warnings) console.warn(`WARN  ${warning}`);
  for (const error of errors) console.error(`ERROR ${error}`);

  if (errors.length > 0) {
    console.error(`\n校验失败：${errors.length} 个错误，${warnings.length} 个警告`);
    process.exit(1);
  }

  console.log(`校验通过：${skillNames.length} 个技能，${warnings.length} 个警告`);
}

main();
