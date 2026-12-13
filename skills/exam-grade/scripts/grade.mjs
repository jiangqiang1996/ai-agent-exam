#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function parseArgs(argv) {
  const options = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      options._.push(arg);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      options[key] = true;
      continue;
    }
    options[key] = next;
    i += 1;
  }
  return options;
}

function normalizeAnswer(raw) {
  const letters = String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .split("");
  return Array.from(new Set(letters)).sort().join("");
}

function compareAnswers(correct, user) {
  const normalizedCorrect = normalizeAnswer(correct);
  const normalizedUser = normalizeAnswer(user);
  if (!normalizedCorrect) {
    return { ok: false, error: "正确答案中没有 A–Z 选项" };
  }
  if (!normalizedUser) {
    return { ok: false, error: "用户答案中没有 A–Z 选项；如果用户未作答，请直接说明未作答" };
  }
  const isCorrect = normalizedCorrect === normalizedUser;
  const hint = !isCorrect && normalizedCorrect.length === 1 && normalizedUser.length > 1
    ? "这是单选题，只能选择一个选项；多选题才需要多个字母。"
    : null;
  return {
    ok: true,
    correct: isCorrect,
    correctAnswer: normalizedCorrect,
    userAnswer: normalizedUser,
    hint,
  };
}

function out(payload, code = 0) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exitCode = code;
}

function readBatch(options) {
  let raw = "";
  if (typeof options.file === "string") {
    const path = resolve(options.root || process.cwd(), options.file);
    if (!existsSync(path)) throw new Error(`找不到答案文件：${options.file}`);
    raw = readFileSync(path, "utf8");
  } else if (typeof options.content === "string") {
    raw = options.content;
  } else {
    throw new Error("批量判分必须提供 --file 或 --content");
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new Error(`答案文件 JSON 解析失败：${error.message}`);
  }
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.answers) ? parsed.answers : null;
  if (!list || list.length === 0) throw new Error("答案文件需要是非空数组，或包含 answers 数组的对象");
  return list;
}

function handleBatch(options) {
  const list = readBatch(options);
  const results = [];
  let correctCount = 0;
  for (let index = 0; index < list.length; index += 1) {
    const entry = list[index];
    if (!entry || typeof entry !== "object") {
      throw new Error(`第 ${index + 1} 条不是对象`);
    }
    const compared = compareAnswers(entry.correct, entry.user);
    if (!compared.ok) {
      throw new Error(`第 ${index + 1} 条无法判分：${compared.error}`);
    }
    if (compared.correct) correctCount += 1;
    results.push({
      id: entry.id ?? String(index + 1),
      correct: compared.correct,
      correctAnswer: compared.correctAnswer,
      userAnswer: compared.userAnswer,
      hint: compared.hint,
    });
  }
  const total = results.length;
  out({
    ok: true,
    action: "batch",
    status: "graded",
    total,
    correctCount,
    wrongCount: total - correctCount,
    accuracy: Math.round((correctCount / total) * 1000) / 10,
    message: `批量判分：${correctCount}/${total} 正确，正确率 ${Math.round((correctCount / total) * 1000) / 10}%`,
    results,
  });
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const action = options._[0];
  const type = options.type || (action === "batch" ? "batch" : "objective");

  try {
    if (type === "batch") {
      handleBatch(options);
      return;
    }

    if (type !== "objective" && type !== "subjective") {
      out({ ok: false, type, error: "--type 只能是 objective、subjective 或 batch" }, 1);
      return;
    }

    if (type === "subjective") {
      out({
        ok: true,
        type: "subjective",
        message: "主观题需要按评分维度判断，请使用技能文档中的四维评分流程。",
      });
      return;
    }

    const correct = options.correct;
    const user = options.user;
    if (typeof correct !== "string" || typeof user !== "string") {
      out({ ok: false, type, error: "必须提供 --correct 和 --user" }, 1);
      return;
    }
    const compared = compareAnswers(correct, user);
    if (!compared.ok) {
      out({ ok: false, type, error: compared.error }, 1);
      return;
    }
    out({
      ok: true,
      type,
      correct: compared.correct,
      correctAnswer: compared.correctAnswer,
      userAnswer: compared.userAnswer,
      hint: compared.hint,
      message: compared.correct ? "回答正确" : `回答错误，正确答案是 ${compared.correctAnswer}`,
    });
  } catch (error) {
    out({ ok: false, type, error: error instanceof Error ? error.message : String(error) }, 1);
  }
}

main();
