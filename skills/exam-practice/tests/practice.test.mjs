import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/practice.mjs", import.meta.url));

function run(root, args) {
  const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
  return JSON.parse(result.stdout);
}

function write(root, name, content) {
  const path = join(root, name);
  writeFileSync(path, content, "utf8");
  return path;
}

test("import recognises numbered questions, headings, inline answers and duplicates", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const file = write(root, "questions.md", [
      "# 软考中级",
      "",
      "## 综合知识",
      "",
      "1. 项目进度压缩中，快速跟进的主要风险是？",
      "A. 成本降低",
      "B. 返工增加",
      "C. 范围扩大",
      "D. 质量提高",
      "答案：B",
      "解析：快速跟进并行开展任务，容易增加返工和协调风险。",
      "",
      "2. 关于风险登记册，下列说法正确的是（ ）。",
      "A. 只在项目启动时更新",
      "B. 由项目经理单独维护",
      "C. 记录已识别风险及应对措施",
      "D. 不需要干系人参与",
      "【答案】D 解析：略。",
      "",
      "## 案例分析",
      "",
      "3. 某项目因需求变更导致进度延误，项目经理首先应该做什么？",
      "A. 直接压缩工期 B. 走变更控制流程 C. 增加团队成员 D. 降低质量要求",
      "答案：B",
      "",
      "4. 项目进度压缩中，快速跟进的主要风险是？",
      "A. 成本降低",
      "B. 返工增加",
      "C. 范围扩大",
      "D. 质量提高",
      "答案：B",
    ].join("\n"));

    const imported = run(root, ["import", "--file", file]);
    assert.equal(imported.ok, true);
    assert.equal(imported.status, "imported");
    assert.equal(imported.added, 3);
    assert.equal(imported.duplicated, 1);
    assert.equal(imported.invalid, 0);

    const bank = JSON.parse(readFileSync(join(root, "data", "practice", "bank.json"), "utf8"));
    assert.equal(bank.questions.length, 3);
    assert.equal(bank.questions[0].subject, "软考中级");
    assert.equal(bank.questions[0].module, "综合知识");
    assert.equal(bank.questions[0].answer, "B");
    assert.deepEqual(bank.questions[0].options.map((option) => option.text), ["成本降低", "返工增加", "范围扩大", "质量提高"]);
    assert.equal(bank.questions[1].answer, "D");
    assert.equal(bank.questions[1].explanation, "略。");
    assert.equal(bank.questions[2].module, "案例分析");

    const repeated = run(root, ["import", "--file", file]);
    assert.equal(repeated.ok, true);
    assert.equal(repeated.status, "duplicated");
    assert.equal(repeated.added, 0);
    assert.equal(repeated.duplicated, 4);
    assert.equal(repeated.total, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("import supports CSV, JSON with BOM, object options and self-generated tags", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const csv = write(root, "questions.csv", [
      "题干,选项A,选项B,选项C,选项D,答案,解析,模块,来源,难度,标签",
      '"下列属于行政处罚的是？","A. 警告","B. 记过","C. 罚金","D. 管制",A,"警告属于行政处罚",法律基础,自编,2,"行政,法律"',
      '"某公司资产负债率为 50%，则权益乘数为？","A. 1.5","B. 2","C. 2.5","D. 3",B,,财管,自编,1,',
    ].join("\n"));
    const csvResult = run(root, ["import", "--file", csv]);
    assert.equal(csvResult.ok, true);
    assert.equal(csvResult.added, 2);

    const json = write(root, "questions.json", `\uFEFF${JSON.stringify([
      {
        stem: "多选：以下属于主刑的是？",
        options: { A: "管制", B: "拘役", C: "罚金", D: "有期徒刑" },
        answer: "ABD",
        explanation: "主刑包括管制、拘役、有期徒刑、无期徒刑和死刑。",
        module: "刑法",
        type: "多选",
        source: "自编",
        tags: ["自编"],
      },
      {
        stem: "概括材料中项目进度延误的主要原因。",
        answer: "需求变更未受控；关键路径资源不足",
        module: "案例分析",
        type: "主观",
        minutes: 12,
      },
    ])}`);
    const jsonResult = run(root, ["import", "--file", json]);
    assert.equal(jsonResult.ok, true);
    assert.equal(jsonResult.added, 2);
    assert.equal(jsonResult.selfGenerated, 1);
    assert.equal(jsonResult.total, 4);

    const stats = run(root, ["stats"]);
    assert.equal(stats.stats.selfGenerated, 1);

    const list = run(root, ["list", "--limit", "10"]);
    const csvQuestion = list.items.find((item) => item.module === "法律基础");
    assert.deepEqual(csvQuestion.options.map((option) => option.text), ["警告", "记过", "罚金", "管制"]);
    assert.equal(csvQuestion.answer, "A");
    assert.equal(csvQuestion.difficulty, 2);
    assert.deepEqual(csvQuestion.tags, ["行政", "法律"]);

    const multiple = list.items.find((item) => item.module === "刑法");
    assert.equal(multiple.type, "multiple");
    assert.equal(multiple.answer, "ABD");

    const subjective = list.items.find((item) => item.module === "案例分析");
    assert.equal(subjective.type, "subjective");
    assert.equal(subjective.minutes, 12);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("plan schedules all questions, today mixes reviews, and record advances the unified interval", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const questions = [];
    for (const module of ["会计", "税法", "审计"]) {
      for (let index = 1; index <= 4; index += 1) {
        questions.push({
          stem: `${module} 第 ${index} 题`,
          options: { A: "甲", B: "乙", C: "丙", D: "丁" },
          answer: "A",
          explanation: "解析",
          module,
          source: "自编",
        });
      }
    }
    const file = write(root, "bank.json", JSON.stringify(questions));
    const imported = run(root, ["import", "--file", file]);
    assert.equal(imported.ok, true);
    assert.equal(imported.added, 12);

    const planned = run(root, [
      "plan",
      "--days", "4",
      "--daily-minutes", "20",
      "--review-ratio", "0.25",
      "--start", "2026-01-01",
      "--weak", "会计",
    ]);
    assert.equal(planned.ok, true);
    assert.equal(planned.status, "created");
    assert.equal(planned.plan.totalQuestions, 12);
    assert.equal(planned.plan.unscheduled, 0);

    const plan = JSON.parse(readFileSync(join(root, "data", "practice", "plan.json"), "utf8"));
    const plannedIds = plan.days.flatMap((day) => day.questionIds);
    assert.equal(plannedIds.length, 12);
    assert.equal(new Set(plannedIds).size, 12);

    const today = run(root, ["today", "--date", "2026-01-01", "--minutes", "30"]);
    assert.equal(today.ok, true);
    assert.equal(today.items.length > 0, true);
    const first = today.items[0];

    const wrong = run(root, ["record", "--id", first.id, "--result", "wrong", "--date", "2026-01-01"]);
    assert.equal(wrong.ok, true);
    assert.equal(wrong.record.nextReviewAt, "2026-01-02");
    assert.equal(wrong.record.status, "reviewing");

    const nextDay = run(root, ["today", "--date", "2026-01-02", "--minutes", "30"]);
    const review = nextDay.items.find((item) => item.id === first.id);
    assert.equal(review.kind, "review");
    assert.equal(nextDay.summary.dueReviews >= 1, true);

    let record = wrong.record;
    for (let index = 0; index < 6; index += 1) {
      const done = run(root, ["record", "--id", first.id, "--result", "right", "--date", record.nextReviewAt]);
      assert.equal(done.ok, true);
      record = done.record;
    }
    assert.equal(record.status, "mastered");
    assert.equal(record.nextReviewAt, null);

    const stats = run(root, ["stats", "--date", "2026-03-01"]);
    assert.equal(stats.ok, true);
    assert.equal(stats.stats.attempted, 1);
    assert.equal(stats.stats.mastered, 1);
    assert.equal(stats.stats.accuracy, 85.7);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("paper builds a module blueprint, reports shortfall and persists the latest paper", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const questions = [];
    for (const [module, count] of [["资料分析", 3], ["判断推理", 2], ["言语理解", 1]]) {
      for (let index = 1; index <= count; index += 1) {
        questions.push({
          stem: `${module} 第 ${index} 题`,
          options: { A: "甲", B: "乙", C: "丙", D: "丁" },
          answer: "A",
          module,
          subject: "行测",
          source: "自编",
        });
      }
    }
    run(root, ["import", "--file", write(root, "paper.json", JSON.stringify(questions))]);

    const paper = run(root, [
      "paper",
      "--subject", "行测",
      "--modules", "资料分析:2,判断推理:2,数量关系:1",
      "--name", "行测小模考",
      "--date", "2026-01-01",
    ]);
    assert.equal(paper.ok, true);
    assert.equal(paper.status, "created");
    assert.equal(paper.paper.totalQuestions, 4);
    assert.equal(paper.paper.name, "行测小模考");
    assert.equal(paper.paper.date, "2026-01-01");
    assert.equal(paper.paper.sections.length, 2);
    assert.equal(paper.paper.sections[0].module, "资料分析");
    assert.equal(paper.paper.sections[0].questionIds.length, 2);
    assert.equal(paper.paper.shortfall["数量关系"], 1);

    const saved = JSON.parse(readFileSync(join(root, "data", "practice", "paper.json"), "utf8"));
    assert.equal(saved.totalQuestions, 4);
    assert.equal(saved.sections[0].questions.length, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("paper fills by minutes when no module counts are given", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const questions = [];
    for (let index = 1; index <= 6; index += 1) {
      questions.push({
        stem: `资料分析 第 ${index} 题`,
        options: { A: "甲", B: "乙" },
        answer: "A",
        module: "资料分析",
        subject: "行测",
        minutes: 10,
        source: "自编",
      });
    }
    run(root, ["import", "--file", write(root, "timed.json", JSON.stringify(questions))]);
    const paper = run(root, ["paper", "--subject", "行测", "--minutes", "35"]);
    assert.equal(paper.ok, true);
    assert.equal(paper.paper.totalQuestions, 3);
    assert.equal(paper.paper.estimatedMinutes, 30);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("remove deletes a question from the bank, progress and plan references", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const file = write(root, "bank.json", JSON.stringify([
      { stem: "题一", options: { A: "甲", B: "乙" }, answer: "A", module: "审计" },
      { stem: "题二", options: { A: "甲", B: "乙" }, answer: "B", module: "审计" },
    ]));
    run(root, ["import", "--file", file]);
    run(root, ["plan", "--days", "2", "--daily-minutes", "30", "--start", "2026-01-01"]);
    const list = run(root, ["list", "--limit", "10"]);
    const removedId = list.items[0].id;
    const removed = run(root, ["remove", "--id", removedId]);
    assert.equal(removed.ok, true);
    assert.equal(removed.remaining, 1);

    const after = run(root, ["list", "--limit", "10"]);
    assert.equal(after.total, 1);
    assert.equal(after.items[0].id === removedId, false);

    const plan = JSON.parse(readFileSync(join(root, "data", "practice", "plan.json"), "utf8"));
    assert.equal(plan.totalQuestions, 1);
    assert.equal(plan.days.flatMap((day) => day.questionIds).includes(removedId), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("module headings infer civil-service subjects", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const file = write(root, "civil-service.md", [
      "## 资料分析",
      "",
      "1. 2025 年某市 GDP 同比增长 5.2%，上年为 4.8%，则两年平均增长约为？",
      "A. 5.0% B. 5.2% C. 5.4% D. 5.6%",
      "答案：A",
      "",
      "## 申论",
      "",
      "2. 根据材料概括基层治理存在的问题。",
      "答案：要点一；要点二",
    ].join("\n"));

    const imported = run(root, ["import", "--file", file]);
    assert.equal(imported.ok, true);
    assert.equal(imported.added, 2);
    const list = run(root, ["list", "--limit", "10"]);
    assert.equal(list.items[0].subject, "行测");
    assert.equal(list.items[0].module, "资料分析");
    assert.equal(list.items[1].subject, "申论");
    assert.equal(list.items[1].module, "申论");
    assert.equal(list.items[1].type, "subjective");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("record rejects a second attempt on the same day", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const file = write(root, "one.json", JSON.stringify([
      { stem: "同一天重复记录", options: { A: "甲", B: "乙" }, answer: "A", module: "审计" },
    ]));
    run(root, ["import", "--file", file]);
    const id = run(root, ["list", "--limit", "1"]).items[0].id;

    const first = run(root, ["record", "--id", id, "--answer", "A", "--date", "2026-01-01"]);
    assert.equal(first.ok, true);
    assert.equal(first.record.stage, 1);
    assert.equal(first.record.nextReviewAt, "2026-01-04");

    const second = run(root, ["record", "--id", id, "--answer", "A", "--date", "2026-01-01"]);
    assert.equal(second.ok, false);
    assert.match(second.error, /已有作答记录/);

    const progress = JSON.parse(readFileSync(join(root, "data", "practice", "progress.json"), "utf8"));
    assert.equal(progress.records[id].attempts, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("today without a plan returns an empty state instead of failing", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const result = run(root, ["today", "--date", "2026-01-01"]);
    assert.equal(result.ok, true);
    assert.equal(result.status, "done");
    assert.match(result.message, /还没有刷题计划/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("invalid inputs fail without creating a usable plan", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-"));
  try {
    const missing = run(root, ["import", "--file", join(root, "missing.md")]);
    assert.equal(missing.ok, false);
    assert.match(missing.error, /找不到文件/);

    const empty = write(root, "empty.md", "这里只有说明文字，没有题目编号。");
    const emptyResult = run(root, ["import", "--file", empty]);
    assert.equal(emptyResult.ok, false);
    assert.equal(emptyResult.status, "empty");

    const badJson = write(root, "bad.json", "{not json}");
    const badResult = run(root, ["import", "--file", badJson]);
    assert.equal(badResult.ok, false);
    assert.match(badResult.error, /JSON 解析失败/);

    const pdf = write(root, "questions.pdf", "%PDF-1.7");
    const pdfResult = run(root, ["import", "--file", pdf]);
    assert.equal(pdfResult.ok, false);
    assert.match(pdfResult.error, /二进制格式/);

    const badType = run(root, ["import", "--file", empty, "--type", "unknown"]);
    assert.equal(badType.ok, false);
    assert.match(badType.error, /--type/);

    const badDifficulty = run(root, ["import", "--file", empty, "--difficulty", "9"]);
    assert.equal(badDifficulty.ok, false);
    assert.match(badDifficulty.error, /--difficulty/);

    const badDate = run(root, ["stats", "--date", "2026-02-31"]);
    assert.equal(badDate.ok, false);
    assert.match(badDate.error, /无效日期/);

    const unknownId = run(root, ["record", "--id", "q_missing", "--result", "right"]);
    assert.equal(unknownId.ok, false);
    assert.match(unknownId.error, /找不到题目/);

    const noQuestions = run(root, ["paper"]);
    assert.equal(noQuestions.ok, false);
    assert.match(noQuestions.error, /题库为空/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
