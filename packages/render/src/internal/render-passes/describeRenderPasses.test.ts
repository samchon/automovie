import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, test } from "vitest";

import { CAPTURE_PLAN_KEYS } from "../capture-host/CAPTURE_PLAN_KEYS";
import { describeRenderPasses } from "./describeRenderPasses";

/** The names in the first column of every table of the request document. */
async function documented(): Promise<string[]> {
  const text: string = await readFile(
    path.join(__dirname, "../../../docs/capture-requests.md"),
    "utf8",
  );
  return text
    .split("\n")
    .filter((line: string): boolean => line.startsWith("|"))
    .flatMap((line: string): string[] =>
      [...line.split("|")[1]!.matchAll(/`([a-z][a-z0-9-]*)`/gu)].map((match): string => match[1]!),
    );
}

describe("describeRenderPasses", (): void => {
  test("has every built-in pass and request key in the document, once", async (): Promise<void> => {
    const names: string[] = await documented();
    const passes: string[] = describeRenderPasses().map(({ id }): string => id);
    for (const name of new Set<string>([...passes, ...CAPTURE_PLAN_KEYS]))
      assert.equal(names.filter((one: string): boolean => one === name).length, 1, name);
  });
});
