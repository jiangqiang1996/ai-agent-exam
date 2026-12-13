import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/grade.mjs", import.meta.url));

function run(args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return JSON.parse(result.stdout);
}

test("objective grading normalizes case, separators and order", () => {
  const correct = run(["--type", "objective", "--correct", "ABD", "--user", "a,b,d"]);
  assert.equal(correct.ok, true);
  assert.equal(correct.correct, true);
  assert.equal(correct.userAnswer, "ABD");

  const wrong = run(["--type", "objective", "--correct", "B", "--user", "C"]);
  assert.equal(wrong.correct, false);
  assert.match(wrong.message, /B/);

  const duplicate = run(["--type", "objective", "--correct", "AB", "--user", "AAB"]);
  assert.equal(duplicate.correct, true);

  const empty = run(["--type", "objective", "--correct", "B", "--user", ""]);
  assert.equal(empty.ok, false);
  assert.match(empty.error, /没有 A–Z/);

  const singleHint = run(["--type", "objective", "--correct", "B", "--user", "AC"]);
  assert.equal(singleHint.correct, false);
  assert.match(singleHint.hint, /单选题/);
});

test("subjective grading returns a rubric instruction", () => {
  const result = run(["--type", "subjective"]);
  assert.equal(result.ok, true);
  assert.equal(result.type, "subjective");
  assert.match(result.message, /评分维度/);
});

test("batch grading reads a JSON file and reports accuracy", () => {
  const dir = mkdtempSync(join(tmpdir(), "exam-grade-"));
  try {
    const file = join(dir, "answers.json");
    writeFileSync(file, JSON.stringify([
      { id: "1", correct: "B", user: "b" },
      { id: "2", correct: "ABD", user: "AB" },
      { id: "3", correct: "C", user: "C" },
    ]), "utf8");
    const result = run(["batch", "--file", file]);
    assert.equal(result.ok, true);
    assert.equal(result.total, 3);
    assert.equal(result.correctCount, 2);
    assert.equal(result.wrongCount, 1);
    assert.equal(result.accuracy, 66.7);
    assert.equal(result.results[1].correct, false);
    assert.equal(result.results[1].correctAnswer, "ABD");
    assert.equal(result.results[1].userAnswer, "AB");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("batch grading rejects an empty or malformed list", () => {
  const empty = run(["batch", "--content", "[]"]);
  assert.equal(empty.ok, false);
  assert.match(empty.error, /非空数组/);

  const malformed = run(["batch", "--content", "[{\"id\":\"1\"}]"]);
  assert.equal(malformed.ok, false);
  assert.match(malformed.error, /无法判分/);
});
