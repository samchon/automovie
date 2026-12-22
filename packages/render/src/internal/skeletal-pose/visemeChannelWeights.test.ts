import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanVisemeWeights } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";

function visemeChannelWeights(input: IAutoMovieHumanVisemeWeights): ReadonlyMap<string, number> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished((): void => compiler.close());
  const result = compiler.motion.author.visemes(input);
  assert.ok(result.success);
  return result.value;
}

describe("viseme channel weights", () => {
  test("maps distinct vowels and adds their jaw contributions", () => {
    const mixed: ReadonlyMap<string, number> = visemeChannelWeights({ aa: 0.5, O: 0.5 });
    assert.equal(mixed.get("aa"), 0.5);
    assert.equal(mixed.get("oh"), 0.5);
    assert.ok(Math.abs((mixed.get("jawOpen") ?? 0) - 0.8) < 1e-12);
  });

  test("omits closed-lip channels and clamps each contribution before summing", () => {
    assert.equal(visemeChannelWeights({ sil: 1, PP: 1, FF: 1 }).size, 0);
    assert.equal(visemeChannelWeights({ aa: 3 }).get("aa"), 1);
    assert.equal(visemeChannelWeights({ aa: -1 }).get("aa"), 0);
    assert.equal(visemeChannelWeights({ aa: 1, O: 1 }).get("jawOpen"), 1.6);
    assert.equal(visemeChannelWeights({ TH: 0.5, DD: 0.5 }).get("ih"), 1);
  });
});
