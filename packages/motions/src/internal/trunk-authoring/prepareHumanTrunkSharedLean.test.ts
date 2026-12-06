import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";
import { prepareHumanTrunkSharedLean } from "./prepareHumanTrunkSharedLean";

describe("prepareHumanTrunkSharedLean", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const upright: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 0,
    pitch: 2,
    roll: 1,
    joints: {},
    limbs: {},
  };
  // The spine's shares of a forward bend, lumbar to thoracic 0.28 to 0.08.
  const shared = (share: IAutoMovieMotionHumanTrunk.Share) =>
    prepareHumanTrunkSharedLean(body, {
      share,
      weights: { lumbar: 0.28, thoracic: 0.08, cervical: 0 },
    } as IAuthoredHumanTrunkLean);
  const flexion = (posture: IAutoMovieMotionHumanPosture, bone: "spine" | "chest"): number =>
    posture.joints[bone]?.[0] ?? 0;

  test("tips the pelvis alone with the hips share, a left lean a negative roll", () => {
    const tipped = shared("hips")(upright, 10, 4);
    assert.ok(nclose(tipped.pitch - upright.pitch, 10, 1e-12) && nclose(tipped.roll - upright.roll, -4, 1e-12));
    assert.deepEqual(tipped.joints, {});
  });

  test("flexes only the spine by its shares with the spine share", () => {
    const bent = shared("spine")(upright, 6, 0);
    assert.equal(bent.pitch, upright.pitch);
    assert.ok(nclose(flexion(bent, "spine"), (6 * 0.28) / 0.36, 1e-9));
    assert.ok(nclose(flexion(bent, "chest"), (6 * 0.08) / 0.36, 1e-9));
  });

  test("gives the pelvis its rhythm share forward and the spine the rest", () => {
    const rhythm = shared("rhythm")(upright, 20, 0);
    assert.ok(nclose(rhythm.pitch - upright.pitch, 12.8, 1e-9));
    assert.ok(nclose(flexion(rhythm, "spine"), 5.6, 1e-9) && nclose(flexion(rhythm, "chest"), 1.6, 1e-9));
    // Backward, the pelvis takes the whole lean.
    const back = shared("rhythm")(upright, -10, 0);
    assert.ok(nclose(back.pitch - upright.pitch, -10, 1e-12));
    assert.deepEqual([flexion(back, "spine"), flexion(back, "chest")], [0, 0]);
  });

  test("reads the body only at preparation", () => {
    let reads: number = 0;
    const watched: IAutoMovieMotionHumanBody = new Proxy(body, {
      get(target, key, receiver) {
        ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const prepared = prepareHumanTrunkSharedLean(watched, {
      share: "rhythm",
      weights: { lumbar: 0.28, thoracic: 0.08, cervical: 0 },
    } as IAuthoredHumanTrunkLean);
    const fixed: number = reads;
    assert.ok(fixed > 0);
    for (const forward of [20, -5, 12, 20]) prepared(upright, forward, 3);
    assert.equal(reads, fixed);
  });
});
