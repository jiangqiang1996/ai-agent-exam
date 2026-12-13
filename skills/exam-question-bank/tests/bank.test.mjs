import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/bank.mjs", import.meta.url));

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
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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

    const bank = JSON.parse(readFileSync(join(root, "data", "question-bank", "bank.json"), "utf8"));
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

test("import supports CSV, JSON with BOM, object options and multiple answers", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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
    assert.equal(multiple.options.length, 4);

    const subjective = list.items.find((item) => item.module === "案例分析");
    assert.equal(subjective.type, "subjective");
    assert.equal(subjective.minutes, 12);
    assert.equal(subjective.answer, "需求变更未受控；关键路径资源不足");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("text import handles question numbers, inline options, missing answers and subjective questions", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
  try {
    const file = write(root, "mixed.md", [
      "模块：税法",
      "来源：自编",
      "",
      "第1题 以下属于多选的是（ ）",
      "A. 甲",
      "B. 乙",
      "C. 丙",
      "D. 丁",
      "答案：AB 解析：甲和乙正确。",
      "",
      "2、没有答案的题",
      "A、一",
      "B、二",
      "",
      "3. 主观题：请概括问题。",
      "答案：问题一是……",
    ].join("\n"));

    const imported = run(root, ["import", "--file", file]);
    assert.equal(imported.ok, true);
    assert.equal(imported.added, 3);
    assert.equal(imported.warnings, 1);
    assert.equal(imported.issues[0].severity, "warning");

    const list = run(root, ["list", "--limit", "10"]);
    assert.equal(list.items[0].type, "multiple");
    assert.equal(list.items[0].answer, "AB");
    assert.equal(list.items[1].answer, "");
    assert.equal(list.items[2].type, "subjective");
    assert.equal(list.items[0].source, "自编");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("plan schedules all questions, today mixes reviews, and record advances the interval", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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
    assert.equal(planned.preview.length > 0, true);

    const plan = JSON.parse(readFileSync(join(root, "data", "question-bank", "plan.json"), "utf8"));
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
    assert.equal(nextDay.summary.selectedReviews >= 1, true);

    let record = wrong.record;
    for (let index = 0; index < 5; index += 1) {
      const done = run(root, ["record", "--id", first.id, "--result", "right", "--date", record.nextReviewAt]);
      assert.equal(done.ok, true);
      record = done.record;
    }
    assert.equal(record.status, "mastered");
    assert.equal(record.nextReviewAt, null);

    const stats = run(root, ["stats", "--date", "2026-02-25"]);
    assert.equal(stats.ok, true);
    assert.equal(stats.stats.attempted, 1);
    assert.equal(stats.stats.mastered, 1);
    assert.equal(stats.stats.accuracy, 83.3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("remove deletes a question from the bank, progress and plan references", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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

    const plan = JSON.parse(readFileSync(join(root, "data", "question-bank", "plan.json"), "utf8"));
    assert.equal(plan.totalQuestions, 1);
    assert.equal(plan.days.flatMap((day) => day.questionIds).includes(removedId), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("text import handles compact options, example labels and numbered explanations", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
  try {
    const file = write(root, "examples.md", [
      "# CPA",
      "",
      "## 会计",
      "",
      "1.5 倍是常见倍数关系，下面进入例题。",
      "",
      "【例题】某设备原价 200 万元，预计使用 5 年，按双倍余额递减法第一年折旧额为多少？",
      "A.40 万元B.80 万元C.100 万元D.120 万元",
      "答案：B",
      "解析：",
      "1. 先确定折旧率",
      "2. 再乘以期初账面净值",
      "",
      "【例题】某公司权益乘数为 2，资产负债率为多少？",
      "A.30%B.40%C.50%D.60%",
      "答案：C",
    ].join("\n"));

    const imported = run(root, ["import", "--file", file]);
    assert.equal(imported.ok, true);
    assert.equal(imported.added, 2);
    assert.equal(imported.invalid, 0);
    assert.equal(imported.warnings, 0);

    const list = run(root, ["list", "--limit", "10"]);
    assert.match(list.items[0].stem, /1\.5 倍/);
    assert.match(list.items[1].stem, /1\.5 倍/);
    assert.deepEqual(list.items[0].options.map((option) => option.text), ["40 万元", "80 万元", "100 万元", "120 万元"]);
    assert.equal(list.items[0].type, "single");
    assert.match(list.items[0].explanation, /先确定折旧率/);
    assert.match(list.items[0].explanation, /再乘以期初账面净值/);
    assert.equal(list.items[0].module, "会计");
    assert.deepEqual(list.items[1].options.map((option) => option.text), ["30%", "40%", "50%", "60%"]);
    assert.equal(list.items[1].answer, "C");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("subject and module headings are preserved for mixed-subject files", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
  try {
    const file = write(root, "mixed-subjects.md", [
      "# 软考中级",
      "",
      "## 综合知识",
      "",
      "1. 项目管理过程组包括哪些？",
      "A. 启动 B. 规划 C. 执行 D. 监控",
      "答案：ABCD",
      "",
      "# 法考",
      "",
      "## 刑法",
      "",
      "2. 正当防卫的成立条件是什么？",
      "A. 不法侵害正在进行",
      "B. 防卫意图",
      "C. 针对不法侵害人",
      "D. 明显超过必要限度",
      "答案：ABC",
      "",
      "# CPA",
      "",
      "## 会计",
      "",
      "3. 长期股权投资的后续计量方法有哪些？",
      "A. 成本法 B. 权益法 C. 公允价值法 D. 重置成本法",
      "答案：AB",
    ].join("\n"));

    const imported = run(root, ["import", "--file", file]);
    assert.equal(imported.ok, true);
    assert.equal(imported.added, 3);
    const list = run(root, ["list", "--limit", "10"]);
    assert.equal(list.items[0].subject, "软考中级");
    assert.equal(list.items[0].module, "综合知识");
    assert.equal(list.items[1].subject, "法考");
    assert.equal(list.items[1].module, "刑法");
    assert.equal(list.items[2].subject, "CPA");
    assert.equal(list.items[2].module, "会计");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("module headings infer civil-service subjects", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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

    const progress = JSON.parse(readFileSync(join(root, "data", "question-bank", "progress.json"), "utf8"));
    assert.equal(progress.records[id].attempts, 1);
    assert.equal(progress.records[id].stage, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CSV accepts JSON options and 题型, and stats reports module accuracy", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
  try {
    const csv = write(root, "mixed.csv", [
      "题干,选项,答案,解析,模块,题型",
      '"以下属于行政处罚种类的是？","[""A. 警告"",""B. 罚款"",""C. 罚金"",""D. 拘役""]",AB,"警告和罚款属于行政处罚",法律基础,多选',
      '"某公司资产负债率为 50%，则权益乘数为？","[""A. 1.5"",""B. 2"",""C. 2.5"",""D. 3""]",B,"权益乘数=1/(1-资产负债率)",财管,单选',
    ].join("\n"));
    const imported = run(root, ["import", "--file", csv]);
    assert.equal(imported.ok, true);
    assert.equal(imported.added, 2);

    const list = run(root, ["list", "--limit", "10"]);
    const multiple = list.items.find((item) => item.module === "法律基础");
    assert.equal(multiple.type, "multiple");
    assert.deepEqual(multiple.options.map((option) => option.text), ["警告", "罚款", "罚金", "拘役"]);

    run(root, ["record", "--id", multiple.id, "--answer", "AB", "--date", "2026-01-01"]);
    const second = list.items.find((item) => item.module === "财管");
    run(root, ["record", "--id", second.id, "--answer", "A", "--date", "2026-01-01"]);

    const stats = run(root, ["stats"]);
    const byModule = Object.fromEntries(stats.stats.byModule.map((item) => [item.module, item]));
    assert.equal(byModule["法律基础"].attempts, 1);
    assert.equal(byModule["法律基础"].correct, 1);
    assert.equal(byModule["法律基础"].accuracy, 100);
    assert.equal(byModule["财管"].attempts, 1);
    assert.equal(byModule["财管"].correct, 0);
    assert.equal(byModule["财管"].accuracy, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("remove recalculates unscheduled count after deleting an unscheduled question", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
  try {
    const questions = [];
    for (let index = 1; index <= 8; index += 1) {
      questions.push({ stem: `题 ${index}`, options: { A: "甲", B: "乙" }, answer: "A", module: "审计" });
    }
    const file = write(root, "eight.json", JSON.stringify(questions));
    run(root, ["import", "--file", file]);
    const planned = run(root, ["plan", "--days", "1", "--daily-minutes", "5", "--review-ratio", "0", "--start", "2026-01-01"]);
    assert.equal(planned.ok, true);
    assert.equal(planned.plan.unscheduled, 6);

    const plan = JSON.parse(readFileSync(join(root, "data", "question-bank", "plan.json"), "utf8"));
    const scheduled = new Set(plan.days.flatMap((day) => day.questionIds));
    const unscheduled = run(root, ["list", "--limit", "10"]).items.find((item) => !scheduled.has(item.id));
    assert.ok(unscheduled);

    const removed = run(root, ["remove", "--id", unscheduled.id]);
    assert.equal(removed.ok, true);
    const updated = JSON.parse(readFileSync(join(root, "data", "question-bank", "plan.json"), "utf8"));
    assert.equal(updated.unscheduled, 5);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("invalid inputs fail without creating a usable plan", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-question-bank-"));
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

    const badQuestion = write(root, "bad-question.md", "1. 缺选项的题\n题型：单选\nA. 只有一个选项\n答案：A\n");
    const badQuestionResult = run(root, ["import", "--file", badQuestion]);
    assert.equal(badQuestionResult.ok, false);
    assert.equal(badQuestionResult.status, "empty");
    assert.equal(badQuestionResult.invalid, 1);
    assert.match(badQuestionResult.error, /没有从文件中识别到可入库的题目/);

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

    const noPlan = run(root, ["today", "--date", "2026-01-01"]);
    assert.equal(noPlan.ok, false);
    assert.match(noPlan.error, /刷题计划/);

    const badDate = run(root, ["stats", "--date", "2026-02-31"]);
    assert.equal(badDate.ok, false);
    assert.match(badDate.error, /无效日期/);

    const unknownId = run(root, ["record", "--id", "q_missing", "--result", "right"]);
    assert.equal(unknownId.ok, false);
    assert.match(unknownId.error, /找不到题目/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
