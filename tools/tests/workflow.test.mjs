import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const skills = resolve(fileURLToPath(new URL("../..", import.meta.url)), "skills");
const profileScript = join(skills, "exam-plan", "scripts", "profile.mjs");
const practiceScript = join(skills, "exam-practice", "scripts", "practice.mjs");
const gradeScript = join(skills, "exam-grade", "scripts", "grade.mjs");

function run(script, root, args) {
  const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
  assert.equal(result.stderr, "", `stderr: ${result.stderr}`);
  return JSON.parse(result.stdout);
}

test("plan → practice → grade workflow shares one local data model", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-workflow-"));
  try {
    const profile = run(profileScript, root, [
      "set",
      "--name", "流程考生",
      "--exam", "guokao",
      "--region", "广东",
      "--identity", "在职",
      "--target-date", "2026-11-29",
      "--daily-minutes", "60",
    ]);
    assert.equal(profile.status, "created");
    assert.equal(profile.profile.identity, "working");

    const questions = [];
    for (const [module, count] of [["资料分析", 3], ["判断推理", 2]]) {
      for (let index = 1; index <= count; index += 1) {
        questions.push({
          stem: `${module} 第 ${index} 题`,
          options: { A: "甲", B: "乙", C: "丙", D: "丁" },
          answer: index % 2 === 0 ? "B" : "A",
          explanation: "流程测试解析",
          subject: "行测",
          module,
          source: "自编",
          tags: ["自编"],
        });
      }
    }
    const file = join(root, "questions.json");
    writeFileSync(file, JSON.stringify(questions), "utf8");
    const imported = run(practiceScript, root, ["import", "--file", file]);
    assert.equal(imported.added, 5);

    const plan = run(practiceScript, root, ["plan", "--days", "2", "--daily-minutes", "30", "--start", "2026-01-01"]);
    assert.equal(plan.ok, true);
    assert.equal(plan.plan.totalQuestions, 5);

    const today = run(practiceScript, root, ["today", "--date", "2026-01-01", "--minutes", "30"]);
    assert.equal(today.status, "ready");
    assert.equal(today.items.length > 0, true);
    const first = today.items[0];
    const wrong = run(practiceScript, root, ["record", "--id", first.id, "--result", "wrong", "--date", "2026-01-01"]);
    assert.equal(wrong.record.nextReviewAt, "2026-01-02");

    const error = run(practiceScript, root, [
      "error-add",
      "--topic", "行测 资料分析",
      "--question", "两年平均增长率",
      "--correct", "A",
      "--mine", "B",
      "--reason", "计算失误",
      "--date", "2026-01-01",
    ]);
    assert.equal(error.record.nextReviewAt, "2026-01-02");

    const nextDay = run(practiceScript, root, ["today", "--date", "2026-01-02", "--minutes", "30"]);
    assert.equal(nextDay.summary.dueReviews, 1);
    assert.equal(nextDay.summary.dueErrors, 1);
    assert.equal(nextDay.items.some((item) => item.sourceType === "bank"), true);
    assert.equal(nextDay.items.some((item) => item.sourceType === "error"), true);

    const paper = run(practiceScript, root, ["paper", "--subject", "行测", "--modules", "资料分析:2,判断推理:1", "--date", "2026-01-03"]);
    assert.equal(paper.status, "created");
    assert.equal(paper.paper.totalQuestions, 3);
    assert.equal(paper.paper.sections.length, 2);

    const stats = run(practiceScript, root, ["stats", "--date", "2026-01-02"]);
    assert.equal(stats.stats.errors.total, 1);
    assert.equal(stats.stats.due, 2);
    assert.equal(stats.stats.paper.totalQuestions, 3);

    const answers = join(root, "answers.json");
    writeFileSync(answers, JSON.stringify([
      { id: "1", correct: "A", user: "a" },
      { id: "2", correct: "B", user: "C" },
    ]), "utf8");
    const grade = run(gradeScript, root, ["batch", "--file", answers]);
    assert.equal(grade.total, 2);
    assert.equal(grade.correctCount, 1);
    assert.equal(grade.accuracy, 50);

    const savedProfile = JSON.parse(readFileSync(join(root, "data", "profile.json"), "utf8"));
    assert.equal(savedProfile.name, "流程考生");
    const savedErrors = JSON.parse(readFileSync(join(root, "data", "practice", "errors.json"), "utf8"));
    assert.equal(savedErrors.records.length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
