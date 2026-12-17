import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import type { IChoice } from "./IChoice";
import type { IChosen } from "./IChosen";
import { choose } from "./choose";
import { entered } from "./entered";

describe("human-reach-stance choose", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const entryStance = entered(context.entry.posture);

  test("returns null stance immediately when the entry posture already satisfies reaches", () => {
    let probed: number = 0;
    const chosen: IChosen<string> = requireMotionValue(choose(context, "right", {
      lower: { x: 0, y: 0.5, z: 0.4 },
      nearer: [0.5],
      entry: { stance: entryStance, result: "ok" },
      probe: () => {
        probed++;
        return "probed";
      },
      toward: () => ({ x: 0, y: 0.5, z: 0.4 }),
      reaches: (r) => r === "ok",
    }));
    assert.equal(chosen.stance, null);
    assert.equal(chosen.tested, "ok");
    assert.equal(probed, 0);
  });

  test("stops at the first lowered candidate that satisfies reaches without turning or stepping", () => {
    const probes: number[] = [];
    const chosen: IChosen<boolean> = requireMotionValue(choose(context, "right", {
      lower: { x: -0.2, y: 0.25, z: 0.35 },
      // At 55 cm a stoop already reaches this point and the hips can
      // rise. Ask for 50 cm so the selected stance must bend the knees.
      nearer: [0.5, 0.45],
      entry: { stance: entryStance, result: false },
      probe: (stance) => {
        probes.push(stance.posture.root.y);
        return true;
      },
      toward: () => ({ x: -0.2, y: 0.25, z: 0.35 }),
      reaches: (r) => r,
    }));
    assert.equal(probes.length, 1);
    assert.equal(chosen.tested, true);
    assert.ok(chosen.stance !== null);
    assert.ok(chosen.stance.posture.root.y < context.entry.posture.root.y);
  });

  test("falls through lowering to turning when lowering probes stay false and turning succeeds", () => {
    let calls: number = 0;
    const chosen: IChosen<boolean> = requireMotionValue(choose(context, "right", {
      lower: { x: -0.2, y: 0.25, z: 0.35 },
      nearer: [0.5],
      entry: { stance: entryStance, result: false },
      probe: () => {
        calls++;
        return calls === 2;
      },
      toward: () => ({ x: -0.6, y: 0.9, z: -0.3 }),
      reaches: (r) => r,
    }));
    assert.equal(calls, 2);
    assert.equal(chosen.tested, true);
    assert.ok(chosen.stance !== null);
  });

  test("a missed material point still allows a planted lowering to the fitted wrist", () => {
    const chosen: IChosen<boolean> = requireMotionValue(choose(context, "right", {
      lower: { x: -0.2, y: -0.7, z: 0.35 },
      nearer: [undefined],
      wristReaches: [0.5],
      entry: { stance: entryStance, result: false },
      probe: (stance) => stance.posture.root.y < context.entry.posture.root.y,
      toward: () => ({ x: -0.2, y: 0.25, z: 0.35 }),
      reaches: (reached) => reached,
    }));
    assert.equal(chosen.tested, true);
    assert.ok(chosen.stance !== null);
    assert.equal(chosen.stance.at(0).root.y, context.entry.posture.root.y);
    assert.ok(chosen.stance.at(1).root.y < context.entry.posture.root.y);
  });

  test("an admitting chooser offers its stances in turn, each read once, and refuses with what they broke once spent", () => {
    const refusal: IAutoMovieMotionError = refuseHumanMotion({
      kind: "reach",
      axis: "stance",
      value: 0,
      reason: "the first lowering's arm passes into the thigh",
      fix: "none",
    }).errors[0]!;
    let admissions: number = 0;
    const first: IAutoMovieResult<IChosen<boolean>, IAutoMovieMotionError, null> = choose(context, "right", {
      lower: { x: -0.2, y: 0.25, z: 0.35 },
      nearer: [0.5, 0.45],
      entry: { stance: entryStance, result: false },
      probe: () => true,
      toward: () => ({ x: -0.2, y: 0.25, z: 0.35 }),
      reaches: (r) => r,
      admit: () =>
        ++admissions === 1
          ? { success: false, value: null, errors: [refusal] }
          : { success: true, value: undefined },
    });
    const chosen: IChosen<boolean> = requireMotionValue(first);
    assert.equal(admissions, 2, "the first stance is refused, the next admitted");
    assert.ok(chosen.stance !== null);
    assert.ok(chosen.next !== undefined);
    const second: IAutoMovieResult<IChosen<boolean>, IAutoMovieMotionError, null> = chosen.next();
    assert.equal(chosen.next(), second, "the next stance is read once");
    assert.ok(second.success);
    let last: IAutoMovieResult<IChosen<boolean>, IAutoMovieMotionError, null> = second;
    for (let i: number = 0; i < 8 && last.success && last.value.next !== undefined; ++i)
      last = last.value.next();
    assert.ok(!last.success, "the stances are spent");
    assert.ok(last.errors.includes(refusal), "the refusal the law gave is kept");
    assert.ok(
      last.errors.every((error: IAutoMovieMotionError): boolean => error.kind === "reach"),
      "every kept refusal is a reach's, the lowerings' with the law's",
    );
  });

  test("an admitting chooser neither turns nor steps an unlowered body toward a place below its reach", () => {
    let probes: number = 0;
    const far: IAutoMovieVector3 = { x: -0.2, y: 0.02, z: 3 };
    const choice: IChoice<boolean> = {
      lower: far,
      nearer: [undefined],
      entry: { stance: entryStance, result: false },
      probe: () => {
        probes++;
        return false;
      },
      toward: () => far,
      reaches: (r) => r,
    };
    const pruned: IAutoMovieResult<IChosen<boolean>, IAutoMovieMotionError, null> = choose(context, "right", {
      ...choice,
      admit: () => ({ success: true, value: undefined }),
    });
    assert.ok(!pruned.success);
    assert.equal(probes, 0, "no turned or stepped stance is searched");
    assert.match(pruned.errors[0]!.reason, /no stoop or squat/, "the lowering's refusal is the diagnosis");
    const searched: IAutoMovieResult<IChosen<boolean>, IAutoMovieMotionError, null> = choose(context, "right", choice);
    assert.ok(searched.success, "a chooser that does not admit gives the last stance tried");
    assert.ok(probes > 0);
  });
});
