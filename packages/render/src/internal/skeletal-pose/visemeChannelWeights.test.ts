import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { visemeChannelWeights } from "./visemeChannelWeights";

describe("viseme channel weights", () => {
  test("maps distinct vowels and adds their jaw contributions", () => {
    const mixed: Map<string, number> = visemeChannelWeights({ aa: 0.5, O: 0.5 });
    assert.equal(mixed.get("aa"), 0.5);
    assert.equal(mixed.get("oh"), 0.5);
    assert.ok(Math.abs((mixed.get("jawOpen") ?? 0) - 0.8) < 1e-12);
  });

  test("omits closed-lip channels and clamps the summed open channels", () => {
    assert.equal(visemeChannelWeights({ sil: 1, PP: 1, FF: 1 }).size, 0);
    assert.equal(visemeChannelWeights({ aa: 3 }).get("aa"), 1);
    assert.equal(visemeChannelWeights({ aa: -1 }).get("aa"), 0);
    assert.equal(visemeChannelWeights({ TH: 0.5, DD: 0.5 }).get("ih"), 1);
  });
});
