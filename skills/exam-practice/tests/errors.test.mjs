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

test("error book add, due, done and stats follow the unified spaced schedule", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-errors-"));
  try {
    const added = run(root, [
      "error-add",
      "--topic", "法考 刑法",
      "--question", "2025 法考客观题：因果关系判断",
      "--correct", "B",
      "--mine", "C",
      "--reason", "计算失误",
      "--note", "截位前先看单位",
      "--date", "2026-01-01",
    ]);
    assert.equal(added.ok, true);
    assert.equal(added.status, "created");
    assert.equal(added.record.nextReviewAt, "2026-01-02");
    assert.equal(added.record.status, "active");

    const notDue = run(root, ["error-due", "--date", "2026-01-01"]);
    assert.equal(notDue.records.length, 0);

    const due = run(root, ["error-due", "--date", "2026-01-02"]);
    assert.equal(due.records.length, 1);
    assert.equal(due.records[0].topic, "法考 刑法");

    const today = run(root, ["today", "--date", "2026-01-02", "--minutes", "30"]);
    assert.equal(today.status, "ready");
    assert.equal(today.items.length, 1);
    assert.equal(today.items[0].sourceType, "error");
    assert.equal(today.items[0].reason, "计算失误");

    const done = run(root, ["error-done", "--id", added.record.id, "--date", "2026-01-02", "--note", "遮住答案重做，做对了"]);
    assert.equal(done.ok, true);
    assert.equal(done.record.reviewCount, 1);
    assert.equal(done.record.nextReviewAt, "2026-01-05");
    assert.match(done.record.note, /遮住答案/);

    const stats = run(root, ["stats", "--date", "2026-01-05"]);
    assert.equal(stats.ok, true);
    assert.equal(stats.stats.errors.total, 1);
    assert.equal(stats.stats.errors.due, 1);
    assert.equal(stats.stats.errors.byTopic[0].topic, "法考 刑法");
    assert.equal(stats.stats.errors.byReason[0].reason, "计算失误");
    assert.equal(stats.stats.due, 1);

    const listed = run(root, ["error-list", "--topic", "法考 刑法"]);
    assert.equal(listed.records.length, 1);

    const dataFile = join(root, "data", "practice", "errors.json");
    assert.equal(existsSync(dataFile), true);
    const saved = JSON.parse(readFileSync(dataFile, "utf8"));
    assert.equal(saved.records[0].id, added.record.id);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("error book marks mastered after six reviews and supports manual status changes", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-errors-"));
  try {
    const added = run(root, [
      "error-add",
      "--topic", "CPA 会计",
      "--question", "CPA 会计：合并报表抵销",
      "--reason", "方法不会",
      "--date", "2026-01-01",
    ]);
    assert.equal(added.ok, true);

    const dates = ["2026-01-02", "2026-01-05", "2026-01-12", "2026-01-26", "2026-02-25", "2026-04-26"];
    let last;
    for (const date of dates) {
      last = run(root, ["error-done", "--id", added.record.id, "--date", date]);
      assert.equal(last.ok, true);
    }
    assert.equal(last.record.reviewCount, 6);
    assert.equal(last.record.status, "mastered");
    assert.equal(last.record.nextReviewAt, null);

    const second = run(root, [
      "error-add",
      "--topic", "软考 项目管理",
      "--question", "软考高级：关键路径计算",
      "--date", "2026-01-01",
    ]);
    const manual = run(root, ["error-mastered", "--id", second.record.id]);
    assert.equal(manual.status, "mastered");

    const third = run(root, [
      "error-add",
      "--topic", "建造师 实务",
      "--question", "一级建造师：索赔成立条件",
      "--date", "2026-01-01",
    ]);
    const archived = run(root, ["error-archive", "--id", third.record.id]);
    assert.equal(archived.status, "archived");
    const archivedDone = run(root, ["error-done", "--id", third.record.id, "--date", "2026-01-02"]);
    assert.equal(archivedDone.status, "archived");
    assert.equal(archivedDone.record.reviewCount, 0);

    const fourth = run(root, [
      "error-add",
      "--topic", "教资 科目二",
      "--question", "材料分析：教师职业道德",
      "--date", "2026-01-01",
    ]);
    const removed = run(root, ["error-remove", "--id", fourth.record.id]);
    assert.equal(removed.status, "removed");

    const listed = run(root, ["error-list"]);
    assert.equal(listed.records.length, 3);
    assert.equal(run(root, ["error-list", "--status", "active"]).records.length, 0);
    assert.equal(run(root, ["error-list", "--status", "mastered"]).records.length, 2);
    assert.equal(run(root, ["error-list", "--status", "archived"]).records.length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("error book rejects a second review on the same day", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-errors-"));
  try {
    const added = run(root, [
      "error-add",
      "--topic", "法考 刑法",
      "--question", "同一天重复点击完成",
      "--date", "2026-01-01",
    ]);
    const first = run(root, ["error-done", "--id", added.record.id, "--date", "2026-01-02"]);
    assert.equal(first.ok, true);
    assert.equal(first.record.reviewCount, 1);

    const second = run(root, ["error-done", "--id", added.record.id, "--date", "2026-01-02"]);
    assert.equal(second.ok, false);
    assert.match(second.error, /已复习过/);

    const listed = run(root, ["error-list"]);
    assert.equal(listed.records[0].reviewCount, 1);
    assert.equal(listed.records[0].nextReviewAt, "2026-01-05");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("today merges bank reviews and error reviews into one queue", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-errors-"));
  try {
    const file = write(root, "bank.json", JSON.stringify([
      { stem: "资料分析 第 1 题", options: { A: "甲", B: "乙" }, answer: "A", module: "资料分析", subject: "行测" },
    ]));
    run(root, ["import", "--file", file]);
    run(root, ["plan", "--days", "1", "--daily-minutes", "30", "--start", "2026-01-01"]);
    const question = run(root, ["list", "--limit", "1"]).items[0];
    run(root, ["record", "--id", question.id, "--result", "wrong", "--date", "2026-01-01"]);

    const error = run(root, [
      "error-add",
      "--topic", "资料分析",
      "--question", "增长率复算",
      "--reason", "计算失误",
      "--date", "2026-01-01",
    ]);

    const today = run(root, ["today", "--date", "2026-01-02", "--minutes", "30"]);
    assert.equal(today.ok, true);
    assert.equal(today.summary.dueReviews, 1);
    assert.equal(today.summary.dueErrors, 1);
    const bankItem = today.items.find((item) => item.sourceType === "bank");
    const errorItem = today.items.find((item) => item.sourceType === "error");
    assert.equal(bankItem.kind, "review");
    assert.equal(errorItem.kind, "error");
    assert.equal(errorItem.id, error.record.id);
    assert.equal(errorItem.reason, "计算失误");
    assert.match(errorItem.reviewReason, /错题复习/);

    const done = run(root, ["error-done", "--id", error.record.id, "--date", "2026-01-02"]);
    assert.equal(done.ok, true);
    const after = run(root, ["today", "--date", "2026-01-02"]);
    assert.equal(after.summary.dueErrors, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("error book rejects invalid input without creating data", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-practice-errors-"));
  try {
    const missing = run(root, ["error-add", "--topic", "法考 刑法"]);
    assert.equal(missing.ok, false);
    assert.match(missing.error, /question/);

    const badDate = run(root, ["error-add", "--topic", "法考 刑法", "--question", "测试", "--date", "2026-02-31"]);
    assert.equal(badDate.ok, false);
    assert.match(badDate.error, /无效日期/);

    const missingId = run(root, ["error-done"]);
    assert.equal(missingId.ok, false);
    assert.match(missingId.error, /id/);

    const unknown = run(root, ["error-unknown"]);
    assert.equal(unknown.ok, false);
    assert.equal(existsSync(join(root, "data", "practice", "errors.json")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
