import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMoviePhysicalProfile,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSampledBones } from "./prepareSampledBones";

/**
 * A displayed performer of `whole` bones whose readers answer with the bone
 * set they were prepared for and the second they were read at.
 */
function performer(whole: number): {
  displayed: IAutoMovieMotionHumanPerformance.IDisplayedPerformer;
  prepared: (readonly string[] | undefined)[];
} {
  const prepared: (readonly string[] | undefined)[] = [];
  const displayed = {
    body: { bones: Array.from({ length: whole }, (_, index) => ({ index })) },
    prepareBones: (bones?: readonly AutoMovieHumanoidBone[]) => {
      prepared.push(bones);
      return (t: number): IAutoMovieResolvedBones =>
        ({ bones: bones ?? "all", t }) as unknown as IAutoMovieResolvedBones;
    },
  } as unknown as IAutoMovieMotionHumanPerformance.IDisplayedPerformer;
  return { displayed, prepared };
}

function profile(
  segments: readonly string[],
  joints: readonly [string, string][] = [],
): IAutoMoviePhysicalProfile {
  return {
    segments: segments.map((bone: string) => ({ bone })),
    joints: joints.map(([parent, child]) => ({ parent, child })),
  } as unknown as IAutoMoviePhysicalProfile;
}

function read(value: IAutoMovieResolvedBones): { bones: unknown; t: number } {
  return value as unknown as { bones: unknown; t: number };
}

describe("prepareSampledBones", () => {
  test("binds the profile's bones once and samples each step at its second", () => {
    const { displayed, prepared } = performer(50);
    const at = prepareSampledBones(
      displayed,
      profile(["hips", "spine"], [["spine", "chest"]]),
      new Map(),
      2,
      10,
    );
    assert.deepEqual(prepared, [["hips", "spine", "chest"]]);
    assert.deepEqual(read(at(5)), { bones: ["hips", "spine", "chest"], t: 2.5 });
    at(6);
    assert.equal(prepared.length, 1);
  });

  test("binds the profile with every event site once, read on the steps that add one", () => {
    const { displayed, prepared } = performer(50);
    const demands: Map<number, ReadonlySet<AutoMovieHumanoidBone>> = new Map([
      [1, new Set<AutoMovieHumanoidBone>(["rightHand", "hips", "leftHand"])],
      [2, new Set<AutoMovieHumanoidBone>(["leftHand", "rightHand"])],
      [3, new Set<AutoMovieHumanoidBone>(["hips"])],
      [4, new Set<AutoMovieHumanoidBone>(["head"])],
    ]);
    const at = prepareSampledBones(displayed, profile(["hips"]), demands, 0, 1);
    const union: readonly string[] = ["hips", "head", "leftHand", "rightHand"];
    assert.deepEqual(prepared, [["hips"], union]);
    for (const step of [1, 2, 4]) assert.deepEqual(read(at(step)).bones, union);
    // A step whose sites the profile already binds reads the profile alone.
    assert.deepEqual(read(at(3)).bones, ["hips"]);
    assert.deepEqual(read(at(9)).bones, ["hips"]);
    // Sampling binds nothing further.
    assert.equal(prepared.length, 2);
  });

  test("reads every bone when the profile or a demand covers the skeleton", () => {
    const whole = performer(2);
    const all = prepareSampledBones(whole.displayed, profile(["hips", "spine"]), new Map(), 0, 1);
    assert.deepEqual(whole.prepared, [undefined]);
    assert.equal(read(all(0)).bones, "all");

    const near = performer(3);
    const demands: Map<number, ReadonlySet<AutoMovieHumanoidBone>> = new Map([
      [1, new Set<AutoMovieHumanoidBone>(["head"])],
      [2, new Set<AutoMovieHumanoidBone>(["chest"])],
    ]);
    const at = prepareSampledBones(near.displayed, profile(["hips", "spine"]), demands, 0, 1);
    // Both demands reach the whole skeleton and share one full reader.
    assert.deepEqual(near.prepared, [["hips", "spine"], undefined]);
    assert.equal(read(at(1)).bones, "all");
    assert.equal(read(at(2)).bones, "all");
  });

  test("reads every bone when the profile names a bone outside the humanoid index", () => {
    const { displayed, prepared } = performer(50);
    prepareSampledBones(displayed, profile(["hips", "tail"]), new Map(), 0, 1);
    assert.deepEqual(prepared, [undefined]);
  });
});
