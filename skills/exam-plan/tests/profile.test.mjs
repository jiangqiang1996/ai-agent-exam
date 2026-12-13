import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/profile.mjs", import.meta.url));

function run(root, args) {
  const result = spawnSync(process.execPath, [script, ...args, "--root", root], { encoding: "utf8" });
  return JSON.parse(result.stdout);
}

test("profile show is empty before the first set", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    const shown = run(root, ["show"]);
    assert.equal(shown.ok, true);
    assert.equal(shown.status, "empty");
    assert.equal(shown.profile, null);
    assert.equal(existsSync(join(root, "data", "profile.json")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile set creates a normalized single local profile", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    const created = run(root, [
      "set",
      "--name", "张三",
      "--exam", "软考,法考,事业单位",
      "--region", "广东省",
      "--identity", "在职",
      "--target-date", "2027-05-23",
      "--daily-minutes", "120",
      "--goal", "软考高级一次通过",
    ]);
    assert.equal(created.ok, true);
    assert.equal(created.status, "created");
    assert.equal(created.profile.name, "张三");
    assert.deepEqual(created.profile.examTypes, ["ruankao", "fakao", "shiyedanwei"]);
    assert.equal(created.profile.region, "广东");
    assert.equal(created.profile.identity, "working");
    assert.equal(created.profile.targetDate, "2027-05-23");
    assert.equal(created.profile.dailyMinutes, 120);
    assert.equal(created.profile.goal, "软考高级一次通过");
    assert.equal(created.profile.schemaVersion, 3);
    assert.equal(created.profile.version, 1);

    const file = join(root, "data", "profile.json");
    assert.equal(existsSync(file), true);
    assert.equal(JSON.parse(readFileSync(file, "utf8")).name, "张三");

    const shown = run(root, ["show"]);
    assert.equal(shown.status, "loaded");
    assert.match(shown.message, /张三/);
    assert.match(shown.message, /2027-05-23/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile set updates only supplied fields and clears with unset", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    run(root, ["set", "--name", "李四", "--exam", "cpa", "--region", "江苏", "--daily-minutes", "90"]);
    const updated = run(root, ["set", "--region", "上海", "--goal", "CPA 会计+税法"]);
    assert.equal(updated.status, "updated");
    assert.equal(updated.profile.name, "李四");
    assert.deepEqual(updated.profile.examTypes, ["cpa"]);
    assert.equal(updated.profile.region, "上海");
    assert.equal(updated.profile.dailyMinutes, 90);
    assert.equal(updated.profile.version, 2);

    const unchanged = run(root, ["set", "--region", "上海"]);
    assert.equal(unchanged.status, "unchanged");
    assert.equal(unchanged.profile.version, 2);

    const cleared = run(root, [
      "set",
      "--identity", "unset",
      "--region", "unset",
      "--target-date", "",
      "--daily-minutes", "unset",
      "--goal", "unset",
      "--exam", "unset",
    ]);
    assert.equal(cleared.ok, true);
    assert.equal(cleared.profile.region, null);
    assert.equal(cleared.profile.identity, null);
    assert.equal(cleared.profile.targetDate, null);
    assert.equal(cleared.profile.dailyMinutes, null);
    assert.equal(cleared.profile.goal, null);
    assert.deepEqual(cleared.profile.examTypes, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile set validates every field before writing", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    run(root, ["set", "--name", "王五", "--region", "广东"]);
    const before = JSON.parse(readFileSync(join(root, "data", "profile.json"), "utf8"));

    const badRegion = run(root, ["set", "--name", "赵六", "--region", "火星"]);
    assert.equal(badRegion.ok, false);
    assert.match(badRegion.error, /无效地区/);

    const badDate = run(root, ["set", "--target-date", "2027-02-31"]);
    assert.equal(badDate.ok, false);
    assert.match(badDate.error, /无效考试日期/);

    const badMinutes = run(root, ["set", "--daily-minutes", "5"]);
    assert.equal(badMinutes.ok, false);
    assert.match(badMinutes.error, /每日时长/);

    const badExam = run(root, ["set", "--exam", "ruankao,unknown"]);
    assert.equal(badExam.ok, false);
    assert.match(badExam.error, /无效考试类型/);

    const after = JSON.parse(readFileSync(join(root, "data", "profile.json"), "utf8"));
    assert.equal(after.name, "王五");
    assert.equal(after.region, "广东");
    assert.equal(after.version, before.version);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile set accepts custom Chinese exam names and rejects empty updates", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    const custom = run(root, ["set", "--name", "自定义考生", "--exam", "软考高级,法考,房地产估价师"]);
    assert.equal(custom.ok, true);
    assert.deepEqual(custom.profile.examTypes, ["软考高级", "fakao", "fangdichan"]);

    const empty = run(root, ["set"]);
    assert.equal(empty.ok, false);
    assert.match(empty.error, /至少提供一个字段/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile plan saves content, truncates long plans and requires a profile", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    const missing = run(root, ["plan", "--content", "计划"]);
    assert.equal(missing.ok, false);
    assert.match(missing.error, /还没有学习档案/);

    run(root, ["set", "--name", "计划考生", "--exam", "ruankao"]);
    const saved = run(root, ["plan", "--content", "第一阶段：基础\n第二阶段：强化"]);
    assert.equal(saved.ok, true);
    assert.equal(saved.status, "saved");
    assert.match(saved.profile.studyPlan.content, /第一阶段/);

    const long = run(root, ["plan", "--content", "字".repeat(5200)]);
    assert.equal(long.ok, true);
    assert.equal(long.truncated, true);
    assert.equal(long.profile.studyPlan.content.length, 5000);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile reset requires confirmation and removes the file", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    run(root, ["set", "--name", "重置考生", "--exam", "fakao"]);
    const rejected = run(root, ["reset"]);
    assert.equal(rejected.ok, false);
    assert.match(rejected.error, /--yes/);

    const reset = run(root, ["reset", "--yes"]);
    assert.equal(reset.ok, true);
    assert.equal(reset.status, "removed");
    assert.equal(existsSync(join(root, "data", "profile.json")), false);

    const again = run(root, ["reset", "--yes"]);
    assert.equal(again.status, "empty");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("profile refuses to silently overwrite a corrupt file", () => {
  const root = mkdtempSync(join(tmpdir(), "exam-plan-profile-"));
  try {
    const dir = join(root, "data");
    spawnSync(process.execPath, ["-e", `require('fs').mkdirSync(${JSON.stringify(dir)}, { recursive: true }); require('fs').writeFileSync(${JSON.stringify(join(dir, "profile.json"))}, "{broken", "utf8")`]);
    const shown = run(root, ["show"]);
    assert.equal(shown.ok, false);
    assert.match(shown.error, /无法解析/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
