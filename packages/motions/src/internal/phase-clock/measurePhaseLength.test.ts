import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanPhasesTravel,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { AutoMovieMotionHumanHandFrame } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { measurePhaseLength } from "./measurePhaseLength";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

let plain: IAutoMovieMotionHumanActionContext;
let slowed: IAutoMovieMotionHumanActionContext;
beforeAll(async (): Promise<void> => {
  plain = motionActionContext(await humanFixtureBody("m-average"), {});
  slowed = { ...plain, tempo: 1.5 };
});

function refuses(axis: string): (error: IAutoMovieMotionError) => boolean {
  return (error: IAutoMovieMotionError): boolean =>
    error.kind === "parameter" && error.axis === axis;
}

test("takes given seconds as they are, reading no variation", () => {
  assert.deepEqual(requireMotionValue(measurePhaseLength(plain, "a", 0.75)), { duration: 0.75, uses: [] });
  assert.deepEqual(requireMotionValue(measurePhaseLength(plain, "a", 0)), { duration: 0, uses: [] });
});

test("scales action-tempo seconds by the action's time scale", () => {
  const length = { type: "action-tempo", seconds: 2 } as const;
  assert.deepEqual(requireMotionValue(measurePhaseLength(slowed, "a", length)), { duration: 3, uses: [] });
  assert.deepEqual(requireMotionValue(measurePhaseLength({ ...plain, tempo: undefined }, "a", length)), { duration: 2, uses: [] });
});

test("reads a parameter length from the performer being timed", () => {
  const length = { type: "parameter", name: "hold" } as const;
  for (const hold of [0.5, 0.75])
    assert.deepEqual(
      requireMotionValue(measurePhaseLength({ ...plain, params: { hold } }, "a", length)),
      { duration: hold, uses: [] },
    );
  assert.ok(refuses("hold")(readMotionFinding(measurePhaseLength(plain, "a", length))));
  assert.ok(refuses("a")(readMotionFinding(measurePhaseLength({ ...plain, params: { hold: -1 } }, "a", length))));
});

test("divides one whole between phases and passes on what it read", () => {
  const range: IAutoMovieMotionHumanVariation.IRange = {
    key: "whole",
    novice: 2,
    elite: 1,
    unit: "s",
    source: { type: "provisional", missing: "a measured time" },
    scatter: [0.12, 0.03],
  };
  const of = { type: "range", range } as const;
  const whole = requireMotionValue(measurePhaseLength(plain, "a", of));
  const parts = [0.25, 0.75, 1.5].map((share: number) =>
    requireMotionValue(measurePhaseLength(plain, "a", { type: "part", of, share }, 4)));
  for (const [i, share] of [0.25, 0.75, 1.5].entries()) {
    assert.ok(Math.abs(parts[i]!.duration - whole.duration * share) < 1e-12);
    assert.deepEqual(parts[i]!.uses, whole.uses);
  }
  // A drawn share stretches every phase that names its key alike.
  const share = { type: "range", range: { ...range, key: "share", unit: "" } } as const;
  const [first, second]: number[] = [1, 3].map((seconds: number) =>
    requireMotionValue(measurePhaseLength(plain, "a", { type: "part", of: seconds, share })).duration);
  assert.ok(Math.abs(second! - 3 * first!) < 1e-12);
});

test("refuses a part with no whole of its own seconds", () => {
  assert.ok(refuses("a.of")(readMotionFinding(
    measurePhaseLength(plain, "a", { type: "part", of: { type: "at", time: 2 }, share: 0.5 }),
  )));
  assert.ok(refuses("a")(readMotionFinding(
    measurePhaseLength(plain, "a", { type: "part", of: 2, share: -0.5 }),
  )));
});

test("times an amount at its pace", () => {
  const pace = { amount: 60, seconds: 1.2 } as const;
  for (const [amount, seconds] of [[60, 1.2], [30, 0.6], [0, 0]] as const)
    assert.ok(Math.abs(requireMotionValue(
      measurePhaseLength(plain, "a", { type: "paced", amount, pace }),
    ).duration - seconds) < 1e-12);
  assert.ok(refuses("a.pace")(readMotionFinding(
    measurePhaseLength(plain, "a", { type: "paced", amount: 1, pace: { amount: 0, seconds: 1 } }),
  )));
});

test("times a declared goal as the metres the performer measures to it", () => {
  const { body } = plain;
  const palm: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOf(body, "right", "palm")(
    body.poseResolution.resolveMap(plain.entry.pose),
  ).point;
  const at = (z: number): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: {
      position: { ...palm, z: palm.z + z },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
  });
  const seconds = (
    length: IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport,
  ): number => requireMotionValue(measurePhaseLength(plain, "a", length)).duration;
  // The travel is the palm's own displacement, whatever the limb's reach.
  for (const metres of [0.2, 0.5, 3]) {
    const goal: IAutoMovieMotionHumanPhasesTravel = {
      type: "effector", limb: "rightArm", side: "right", target: at(metres),
    };
    const between: IAutoMovieMotionHumanPhasesTravel = {
      type: "frames", from: at(-metres), to: at(0),
    };
    const stated: number = seconds({ type: "aimed", reach: metres, target: 0.05 });
    const free: number = seconds({ type: "transport", reach: metres });
    for (const reach of [goal, between]) {
      assert.ok(Math.abs(seconds({ type: "aimed", reach, target: 0.05 }) - stated) < 1e-9);
      assert.ok(Math.abs(seconds({ type: "transport", reach }) - free) < 1e-9);
    }
  }
});

test("returns the refusal of a goal or a grip it cannot measure", () => {
  const missing: IAutoMovieMotionFrameTarget = { type: "site", entity: "absent", site: "handle" };
  for (const length of [
    { type: "transport", reach: { type: "effector", limb: "rightArm", side: "right", target: missing } },
    { type: "transport", reach: { type: "frames", from: missing, to: missing } },
    { type: "aimed", reach: 0.3, target: { type: "grip", side: "right", target: missing } },
  ] satisfies (IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport)[])
    readMotionFinding(measurePhaseLength(plain, "a", length));
});

test("refuses negative seconds on the length's axis", () => {
  assert.ok(refuses("phases[0].length")(readMotionFinding(measurePhaseLength(plain, "phases[0].length", -0.1))));
  assert.ok(refuses("b")(readMotionFinding(measurePhaseLength(slowed, "b", { type: "action-tempo", seconds: -1 }))));
});
