import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/review.mjs", import.meta.url));

function run(root, args) {
  const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
  return JSON.parse(result.stdout);
}

test("review add, due, done and stats follow the spaced schedule", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-review-"));
  try {
    const added = run(root, [
      "add",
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

    const notDue = run(root, ["due", "--date", "2026-01-01"]);
    assert.equal(notDue.records.length, 0);

    const due = run(root, ["due", "--date", "2026-01-02"]);
    assert.equal(due.records.length, 1);
    assert.equal(due.records[0].topic, "法考 刑法");

    const done = run(root, ["done", "--id", added.record.id, "--date", "2026-01-02", "--note", "遮住答案重做，做对了"]);
    assert.equal(done.ok, true);
    assert.equal(done.record.reviewCount, 1);
    assert.equal(done.record.nextReviewAt, "2026-01-05");
    assert.match(done.record.note, /遮住答案/);

    const stats = run(root, ["stats", "--date", "2026-01-05"]);
    assert.equal(stats.ok, true);
    assert.equal(stats.stats.total, 1);
    assert.equal(stats.stats.due, 1);
    assert.equal(stats.stats.byTopic[0].topic, "法考 刑法");
    assert.equal(stats.stats.byReason[0].reason, "计算失误");

    const listed = run(root, ["list", "--topic", "法考 刑法"]);
    assert.equal(listed.records.length, 1);

    const dataFile = join(root, "data", "review", "records.json");
    assert.equal(existsSync(dataFile), true);
    const saved = JSON.parse(readFileSync(dataFile, "utf8"));
    assert.equal(saved[0].id, added.record.id);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("review marks mastered after six reviews and supports manual mastered/remove", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-review-"));
  try {
    const added = run(root, [
      "add",
      "--topic", "CPA 会计",
      "--question", "CPA 会计：合并报表抵销",
      "--reason", "方法不会",
      "--date", "2026-01-01",
    ]);
    assert.equal(added.ok, true);

    const dates = ["2026-01-02", "2026-01-05", "2026-01-12", "2026-01-26", "2026-02-25", "2026-04-26"];
    let last;
    for (const date of dates) {
      last = run(root, ["done", "--id", added.record.id, "--date", date]);
      assert.equal(last.ok, true);
    }
    assert.equal(last.record.reviewCount, 6);
    assert.equal(last.record.status, "mastered");
    assert.equal(last.record.nextReviewAt, null);

    const second = run(root, [
      "add",
      "--topic", "软考 项目管理",
      "--question", "软考高级：关键路径计算",
      "--date", "2026-01-01",
    ]);
    const manual = run(root, ["mastered", "--id", second.record.id]);
    assert.equal(manual.status, "mastered");

    const third = run(root, [
      "add",
      "--topic", "建造师 实务",
      "--question", "一级建造师：索赔成立条件",
      "--date", "2026-01-01",
    ]);
    const removed = run(root, ["remove", "--id", third.record.id]);
    assert.equal(removed.status, "removed");
    const listed = run(root, ["list"]);
    assert.equal(listed.records.length, 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("review rejects a second review on the same day", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-review-"));
  try {
    const added = run(root, [
      "add",
      "--topic", "法考 刑法",
      "--question", "同一天重复点击完成",
      "--date", "2026-01-01",
    ]);
    const first = run(root, ["done", "--id", added.record.id, "--date", "2026-01-02"]);
    assert.equal(first.ok, true);
    assert.equal(first.record.reviewCount, 1);

    const second = run(root, ["done", "--id", added.record.id, "--date", "2026-01-02"]);
    assert.equal(second.ok, false);
    assert.match(second.error, /已复习过/);

    const listed = run(root, ["list"]);
    assert.equal(listed.records[0].reviewCount, 1);
    assert.equal(listed.records[0].nextReviewAt, "2026-01-05");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("review rejects invalid input without creating data", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-review-"));
  try {
    const missing = run(root, ["add", "--topic", "法考 刑法"]);
    assert.equal(missing.ok, false);
    assert.match(missing.error, /question/);

    const badDate = run(root, ["add", "--topic", "法考 刑法", "--question", "测试", "--date", "2026-02-31"]);
    assert.equal(badDate.ok, false);
    assert.match(badDate.error, /无效日期/);

    const missingId = run(root, ["done"]);
    assert.equal(missingId.ok, false);
    assert.match(missingId.error, /id/);

    const unknown = run(root, ["unknown"]);
    assert.equal(unknown.ok, false);
    assert.equal(existsSync(join(root, "data", "review", "records.json")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
