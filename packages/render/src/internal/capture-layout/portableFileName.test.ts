import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { portableFileName } from "./portableFileName";
import { portableFileNames } from "./portableFileNames";

describe("portableFileName", (): void => {
  test("keeps a title of any script as it is written", (): void => {
    for (const title of [
      "봄날의 기억",
      "겨울 바다",
      "東京物語",
      "ألف ليلة",
      "Amélie",
      "shot 01",
      "👩‍🚀 launch",
      "console",
      "v1.2",
    ])
      assert.equal(portableFileName(title), title);
    assert.equal(portableFileName("Ame\u0301lie"), "Amélie");
  });

  test("changes only what a file system or a tool refuses, and marks the change", (): void => {
    const cases: readonly [string, RegExp][] = [
      ["shot 01/take", /^shot 01_take-[0-9a-f]{8}$/],
      ["누가?", /^누가_-[0-9a-f]{8}$/],
      ["100% film", /^100_ film-[0-9a-f]{8}$/],
      ["a/../b", /^a_\.\._b-[0-9a-f]{8}$/],
      ["final...", /^final-[0-9a-f]{8}$/],
      ["-y", /^_y-[0-9a-f]{8}$/],
      ["", /^_-[0-9a-f]{8}$/],
      ["..", /^_-[0-9a-f]{8}$/],
      ["con", /^_con-[0-9a-f]{8}$/],
      ["NUL.mp4", /^_NUL\.mp4-[0-9a-f]{8}$/],
      ["a\ud800b", /^a_b-[0-9a-f]{8}$/],
    ];
    for (const [title, expected] of cases)
      assert.match(portableFileName(title), expected, JSON.stringify(title));
    assert.equal(
      new Set(["a/b", "a_b", "a:b", "a?b"].map(portableFileName)).size,
      4,
    );
  });

  test("cuts a long title between graphemes within the length of a file name", (): void => {
    const family: string = "👨‍👩‍👧";
    const first: string = portableFileName(family.repeat(60) + "하나");
    const second: string = portableFileName(family.repeat(60) + "둘");
    assert.notEqual(first, second);
    assert.match(first, new RegExp(`^(?:${family})+-[0-9a-f]{8}$`, "u"));
    assert.ok(new TextEncoder().encode(`${first}.resume.json`).length <= 255);
  });
});

test("keeps names apart that differ only in letter case, in any order", (): void => {
  const names: string[] = portableFileNames(["Hero", "hero", "다리", "Hero"]);
  assert.equal(names[2], "다리");
  assert.equal(names[0], names[3]);
  assert.notEqual(names[0]!.toLowerCase(), names[1]!.toLowerCase());
  assert.deepEqual(portableFileNames(["hero", "Hero"]), [names[1], names[0]]);
});
