import assert from "node:assert/strict";
import { test } from "vitest";

import { playingNeck } from "./playingNeck";
import { useStageCompiler } from "./useStageCompiler";

const session = useStageCompiler();

test("a plane parallel to the string has no unique stop", (): void => {
  const result = session.compiler().model.product(playingNeck(true), { type: "contacts" });
  assert.equal(result.success, false);
  assert.match(JSON.stringify(result.errors), /intersection|parallel/iu);
});
