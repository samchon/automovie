import assert from "node:assert/strict";
import { test } from "vitest";

import { callersOf } from "./callersOf.ts";

test("a repeated question names the callers above the counted function, nearest first", () => {
  const counted = () => callersOf(new Error("asked again").stack);
  function inner(): string { return counted(); }
  function outer(): string { return inner(); }
  function other(): string { return counted(); }
  assert.match(outer(), /^inner < outer < /u);
  assert.match(other(), /^other < /u);
});

test("a caller without a name stays in its place and an absent stack names nobody", () => {
  const stack = ["Error", "    at counted (a.mjs:1:1)", "    at a.mjs:2:1",
    "    at Object.read (a.mjs:3:1)", "    at new Reader (a.mjs:4:1)", "    at beyond (a.mjs:5:1)"].join("\n");
  assert.equal(callersOf(stack), "anonymous < Object.read < Reader");
  assert.equal(callersOf(undefined), "");
});
