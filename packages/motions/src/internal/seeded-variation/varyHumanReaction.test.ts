import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { varyHumanReaction } from "./varyHumanReaction";

describe("varyHumanReaction", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});

  test("draws a positive reaction delay per sense and distinguishes stimuli and repeat indices", () => {
    const seen = varyHumanReaction(context, { sense: "seen" });
    const defaultSense = varyHumanReaction(context, {});
    assert.equal(seen.delay, defaultSense.delay);
    assert.ok(seen.delay > 0);
    assert.equal(seen.uses.length, 1);
    assert.equal(seen.uses[0]!.value, seen.delay);

    const heard = varyHumanReaction(context, { sense: "heard" });
    const touch = varyHumanReaction(context, { sense: "touch" });
    assert.ok(heard.delay > 0 && touch.delay > 0);
    assert.notEqual(seen.uses[0]!.key, heard.uses[0]!.key);
    assert.notEqual(heard.uses[0]!.key, touch.uses[0]!.key);

    const cueA = varyHumanReaction(context, { sense: "heard", stimulus: "whistle" });
    const cueB = varyHumanReaction(context, { sense: "heard", stimulus: "clap" });
    const rep1 = varyHumanReaction(context, { sense: "heard", stimulus: "whistle", repeat: 1 });
    assert.notEqual(cueA.delay, cueB.delay);
    assert.notEqual(cueA.delay, rep1.delay);
  });
});
